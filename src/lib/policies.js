// Políticas do QUÉX: rotas, leitura do texto e download em PDF.

export const POLICY_ORDER = ['termos', 'privacidade', 'reembolso']

export const POLICY_ROUTES = {
  termos: '/terms',
  privacidade: '/privacy',
  reembolso: '/refund',
}

export const POLICY_LABELS = {
  termos: 'Termos de Uso',
  privacidade: 'Política de Privacidade',
  reembolso: 'Política de Reembolso',
}

// Telas que continuam abertas para quem ainda não aceitou a versão atual.
export const POLICY_PATHS = Object.values(POLICY_ROUTES)

/*
  Formato do texto (o mesmo do painel):
  "## " seção, "### " subtítulo, "- " item de lista, linha em branco
  separa parágrafos, **texto** em negrito.
*/
export function parsePolicy(content) {
  const blocks = []
  let paragraph = []
  let list = null

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'p', text: paragraph.join(' ') })
      paragraph = []
    }
  }

  const flushList = () => {
    if (list) {
      blocks.push({ type: 'ul', items: list })
      list = null
    }
  }

  for (const raw of String(content || '').replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim()

    if (!line) {
      flushParagraph()
      flushList()
      continue
    }

    if (line.startsWith('### ')) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'h3', text: line.slice(4).trim() })
    } else if (line.startsWith('## ')) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'h2', text: line.slice(3).trim() })
    } else if (/^[-*] /.test(line)) {
      flushParagraph()
      list = list || []
      list.push(line.slice(2).trim())
    } else {
      flushList()
      paragraph.push(line)
    }
  }

  flushParagraph()
  flushList()
  return blocks
}

// "Texto com **negrito**" -> [{ text, bold }]
export function splitBold(text) {
  return String(text || '')
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map(part =>
      part.startsWith('**') && part.endsWith('**')
        ? { text: part.slice(2, -2), bold: true }
        : { text: part, bold: false }
    )
}

export function formatPolicyDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(date)
}

// As fontes padrão do PDF só têm o alfabeto latino básico (acentos inclusos).
function pdfSafe(text) {
  return String(text || '')
    .replace(/\*\*/g, '')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[•·]/g, '-')
    .replace(/[^\x20-\x7E -ÿ]/g, '')
}

function fileName(title, version) {
  const slug = String(title || 'politica')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `quex-${slug}-v${version}.pdf`
}

export async function downloadPolicyPdf(policy) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  const margin = 18
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const width = pageWidth - margin * 2
  const bottom = pageHeight - margin
  let y = margin

  const ensure = height => {
    if (y + height > bottom) {
      doc.addPage()
      y = margin
    }
  }

  const write = (text, { size = 10.5, style = 'normal', gap = 2, indent = 0, color = [33, 37, 41] } = {}) => {
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const lineHeight = size * 0.42
    const lines = doc.splitTextToSize(pdfSafe(text), width - indent)

    for (const line of lines) {
      ensure(lineHeight)
      doc.text(line, margin + indent, y + lineHeight * 0.8)
      y += lineHeight
    }

    y += gap
  }

  write('QUÉX', { size: 11, style: 'bold', color: [13, 18, 115], gap: 1 })
  write(policy.title, { size: 18, style: 'bold', color: [13, 18, 115], gap: 1.5 })

  const updated = formatPolicyDate(policy.updated_at)
  write(
    `Versão ${policy.version}${updated ? ` · publicada em ${updated}` : ''}`,
    { size: 9.5, color: [88, 93, 114], gap: 6 }
  )

  for (const block of parsePolicy(policy.content)) {
    if (block.type === 'h2') {
      y += 2
      ensure(12)
      write(block.text, { size: 13, style: 'bold', color: [13, 18, 115], gap: 2 })
    } else if (block.type === 'h3') {
      ensure(10)
      write(block.text, { size: 11, style: 'bold', color: [13, 18, 115], gap: 1.5 })
    } else if (block.type === 'ul') {
      for (const item of block.items) {
        write(`-  ${item}`, { indent: 3, gap: 1.2 })
      }
      y += 1.5
    } else {
      write(block.text, { gap: 3 })
    }
  }

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(120, 124, 140)
    doc.text(
      pdfSafe(`quexpescados.com.br · ${policy.title} · versão ${policy.version} · página ${page} de ${pages}`),
      margin,
      pageHeight - 8
    )
  }

  doc.save(fileName(policy.title, policy.version))
}
