import {
  insertOne,
  supabaseRequest,
  updateOne,
} from './db.js'
import {
  DEFAULT_POLICIES,
  POLICY_TYPES,
} from './policyDefaults.js'

export { POLICY_TYPES }

const TITLE_MIN = 3
const TITLE_MAX = 120
const CONTENT_MIN = 20
const CONTENT_MAX = 100000

function mapPolicy(type, row) {
  const fallback = DEFAULT_POLICIES[type]

  return {
    type,
    title: row?.titulo || fallback.titulo,
    content: row?.conteudo || fallback.conteudo,
    version: Number(row?.versao || 1),
    updated_at: row?.atualizado_em || null,
    is_draft: !row,
  }
}

// Texto atual das três políticas. Sem linha no banco, vale o rascunho do código.
export async function loadPolicies() {
  let rows = []

  try {
    rows = await supabaseRequest(
      '/politica?select=tipo,titulo,conteudo,versao,atualizado_em'
    )
  } catch (error) {
    // Antes da migration do módulo 18 a tabela não existe: usa os rascunhos.
    console.warn(
      '[QUÉX] Tabela politica indisponível; usando rascunhos.',
      error?.message || error
    )
  }

  const byType = new Map(
    (rows || []).map(row => [row.tipo, row])
  )

  return POLICY_TYPES.map(type =>
    mapPolicy(type, byType.get(type))
  )
}

// Ex.: "termos:2;privacidade:1;reembolso:1"
export function versionStamp(policies) {
  return policies
    .map(policy => `${policy.type}:${policy.version}`)
    .join(';')
}

export async function acceptPoliciesFor(userId) {
  const policies = await loadPolicies()

  return updateOne(
    'usuario',
    `id=eq.${encodeURIComponent(userId)}`,
    {
      aceitou_politicas: true,
      politicas_aceitas_em: new Date().toISOString(),
      politicas_versao_aceita: versionStamp(policies),
    }
  )
}

export function validatePolicyInput(body) {
  const title = String(body?.title ?? '').trim()
  const content = String(body?.content ?? '').replace(/\r\n/g, '\n').trim()

  if (title.length < TITLE_MIN || title.length > TITLE_MAX) {
    return { error: `O título precisa ter entre ${TITLE_MIN} e ${TITLE_MAX} caracteres.` }
  }

  if (content.length < CONTENT_MIN || content.length > CONTENT_MAX) {
    return { error: `O texto precisa ter entre ${CONTENT_MIN} e ${CONTENT_MAX} caracteres.` }
  }

  return {
    value: {
      title,
      content,
      requireReaccept: body?.require_reaccept !== false,
    },
  }
}

/*
  Publica uma nova versão. A primeira publicação já é a versão 2, porque o
  rascunho do código conta como versão 1 (é o que aparece no cadastro).
  Com requireReaccept, todo mundo volta a aceitou_politicas = false.
*/
export async function publishPolicy({ type, title, content, requireReaccept, actorId }) {
  const current = (await loadPolicies()).find(policy => policy.type === type)
  const now = new Date().toISOString()
  const version = current.version + 1

  const payload = {
    titulo: title,
    conteudo: content,
    versao: version,
    atualizado_em: now,
    atualizado_por: actorId,
  }

  const saved = current.is_draft
    ? await insertOne('politica', { tipo: type, ...payload })
    : await updateOne('politica', `tipo=eq.${encodeURIComponent(type)}`, payload)

  await insertOne('politica_historico', {
    tipo: type,
    versao: version,
    titulo: title,
    conteudo: content,
    publicado_em: now,
    publicado_por: actorId,
    pediu_novo_aceite: requireReaccept,
  })

  if (requireReaccept) {
    await supabaseRequest('/usuario?aceitou_politicas=eq.true', {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ aceitou_politicas: false }),
    })
  }

  return mapPolicy(type, saved)
}
