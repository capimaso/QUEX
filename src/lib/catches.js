/*
  Datas das pescas (módulo 20). O servidor guarda AAAA-MM-DD no fuso de
  São Paulo; aqui só formatamos, sem passar por Date com fuso local.
*/

export const SHELF_DAY_PRESETS = [1, 2, 3, 5, 7]

export function todayISO(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(date)
}

export function addDaysISO(isoDate, days) {
  const [year, month, day] = String(isoDate).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10)
}

function daysBetween(fromIso, toIso) {
  const toUtc = iso => {
    const [year, month, day] = String(iso).split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((toUtc(toIso) - toUtc(fromIso)) / 86400000)
}

// "09/12"
export function shortDate(isoDate) {
  if (!isoDate) return ''
  const [, month, day] = String(isoDate).split('-')
  return `${day}/${month}`
}

// "hoje", "ontem", "anteontem" ou "09/12"
export function caughtLabel(isoDate, today = todayISO()) {
  const diff = daysBetween(isoDate, today)
  if (diff === 0) return 'hoje'
  if (diff === 1) return 'ontem'
  if (diff === 2) return 'anteontem'
  return shortDate(isoDate)
}

// "Pescado hoje" / "Pescado em 09/12"
export function caughtPhrase(isoDate, today = todayISO()) {
  const label = caughtLabel(isoDate, today)
  return /^\d/.test(label) ? `Pescado em ${label}` : `Pescado ${label}`
}

// "Bom até hoje" / "Bom até amanhã" / "Bom até 12/12"
export function goodUntilPhrase(isoDate, today = todayISO()) {
  const diff = daysBetween(today, isoDate)
  if (diff === 0) return 'Bom até hoje'
  if (diff === 1) return 'Bom até amanhã'
  return `Bom até ${shortDate(isoDate)}`
}

// Título da pesca: "Pescado hoje · 09/12" ou "Pescado em 05/12" (sem repetir a data).
export function catchTitle(isoDate, today = todayISO()) {
  const phrase = caughtPhrase(isoDate, today)
  return phrase.includes(' em ') ? phrase : `${phrase} · ${shortDate(isoDate)}`
}
