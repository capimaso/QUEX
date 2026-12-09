import { supabaseRequest, supabaseRpc } from './db.js'

/*
  Pescas (lotes) de cada produto — módulo 20.
  A pesca fica à venda do dia da pesca até `valido_ate` (data de São Paulo),
  enquanto tiver quantidade e não for encerrada pelo vendedor.
*/

export const MAX_SHELF_DAYS = 180

export function todaySP(date = new Date()) {
  // en-CA devolve AAAA-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(date)
}

export function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return date.toISOString().slice(0, 10)
}

export function validIsoDate(value) {
  const text = String(value ?? '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null
  const [year, month, day] = text.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? text
    : null
}

export function mapCatch(row, today = todaySP()) {
  const quantity = Number(row.quantidade || 0)
  const closed = Boolean(row.encerrado_em)
  const expired = String(row.valido_ate) < today

  return {
    id: Number(row.id),
    product_id: Number(row.produto_id),
    caught_on: row.data_pesca,
    good_until: row.valido_ate,
    quantity,
    initial_quantity: Number(row.quantidade_inicial || 0),
    closed,
    expired,
    available: !closed && !expired && quantity > 0,
  }
}

/*
  Pescas por produto. Para o público, só as que estão à venda.
  Para o dono (`includeHistory`), também as esgotadas, encerradas e vencidas
  dos últimos 14 dias, para ele ver o que aconteceu.
*/
export async function loadCatches(productIds, { includeHistory = false } = {}) {
  const ids = [...new Set((productIds || []).map(Number).filter(Boolean))]
  const result = new Map(ids.map(id => [id, []]))
  if (!ids.length) return result

  const today = todaySP()
  const filters = includeHistory
    ? `valido_ate=gte.${addDays(today, -14)}`
    : `valido_ate=gte.${today}&encerrado_em=is.null&quantidade=gt.0`

  let rows = []

  try {
    rows = await supabaseRequest(
      `/produto_lote?select=*&produto_id=in.(${ids.join(',')})&${filters}&order=data_pesca.desc,id.desc`
    )
  } catch (error) {
    // Antes do SQL do módulo 20 a tabela não existe: devolve null e quem
    // chamou continua usando produto.quantidade.
    if (isMissingCatchSchema(error)) return null
    throw error
  }

  for (const row of rows || []) {
    result.get(Number(row.produto_id))?.push(mapCatch(row, today))
  }

  return result
}

export function isMissingCatchSchema(error) {
  const message = String(error?.message || '')
  return /produto_lote|lote_id|quex_vencer_pescas/.test(message) &&
    /does not exist|não existe|schema cache|Could not find/i.test(message)
}

/*
  Marca as pescas vencidas para o total do produto se ajustar.
  No máximo uma vez a cada 10 minutos por instância; falha não atrapalha.
*/
let lastExpiryRun = 0

export async function refreshExpiredCatches() {
  const now = Date.now()
  if (now - lastExpiryRun < 10 * 60 * 1000) return
  lastExpiryRun = now

  try {
    await supabaseRpc('quex_vencer_pescas', {})
  } catch {
    // Sem a função (SQL ainda não rodado) ou instabilidade: tenta de novo
    // na próxima janela de 10 minutos.
  }
}

// Pescas pelo id (carrinho e pedidos). null antes do SQL do módulo 20.
export async function loadCatchesByIds(catchIds) {
  const ids = [...new Set((catchIds || []).map(Number).filter(Boolean))]
  const result = new Map()
  if (!ids.length) return result

  const today = todaySP()

  try {
    const rows = await supabaseRequest(
      `/produto_lote?select=*&id=in.(${ids.join(',')})`
    )
    for (const row of rows || []) {
      result.set(Number(row.id), mapCatch(row, today))
    }
  } catch (error) {
    if (isMissingCatchSchema(error)) return null
    throw error
  }

  return result
}
