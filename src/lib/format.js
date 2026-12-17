// Formatação de exibição compartilhada. Não altera valores, só como eles aparecem.

const brl = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

// "R$ 15,00" — padrão brasileiro, com vírgula decimal.
export function formatBRL(value) {
  const number = Number(value)
  return brl.format(Number.isFinite(number) ? number : 0)
}

// Unidade curta para preço: "/kg", "/unidade", "/dúzia"
export function unitShort(unit) {
  if (unit === 'unidade') return 'unidade'
  if (unit === 'duzia') return 'dúzia'
  return 'kg'
}

// Texto natural para quem não conhece abreviações: "por kg", "por unidade".
export function unitPhrase(unit) {
  return `por ${unitShort(unit)}`
}

// Rótulo do seletor de quantidade: "Quantidade (kg)".
export function quantityLabel(unit) {
  if (unit === 'unidade') return 'Quantidade (unidades)'
  if (unit === 'duzia') return 'Quantidade (dúzias)'
  return 'Quantidade (kg)'
}

export function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`
}

// Quantidade com unidade por extenso: "10 kg", "1 unidade", "3 dúzias".
export function amountWithUnit(amount, unit) {
  const value = Number(amount) || 0
  if (unit === 'unidade') return pluralize(value, 'unidade', 'unidades')
  if (unit === 'duzia') return pluralize(value, 'dúzia', 'dúzias')
  return `${value} kg`
}
