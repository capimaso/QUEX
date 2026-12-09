/*
  Pré-lançamento: cadastros novos fechados, login de quem já tem conta liberado.

  Para abrir os cadastros: defina VITE_SIGNUPS_OPEN=true na Vercel e faça um
  novo deploy (a mesma variável vale para a tela e para estas funções).
  Para liberar alguém antes da abertura: coloque o e-mail em
  SIGNUP_ALLOWED_EMAILS (separe vários por vírgula).
*/
const isTrue = value =>
  String(value ?? '').trim().toLowerCase() === 'true'

export function signupsOpen() {
  return (
    isTrue(process.env.SIGNUPS_OPEN) ||
    isTrue(process.env.VITE_SIGNUPS_OPEN)
  )
}

export function signupAllowed(email) {
  if (signupsOpen()) return true

  const target = String(email ?? '').trim().toLowerCase()
  if (!target) return false

  return String(process.env.SIGNUP_ALLOWED_EMAILS ?? '')
    .split(/[\s,;]+/)
    .map(item => item.trim().toLowerCase())
    .filter(Boolean)
    .includes(target)
}

export const SIGNUPS_CLOSED = {
  error:
    'Os cadastros do QUÉX abrem em breve. Por enquanto, só quem já tem conta consegue entrar.',
  code: 'signups_closed',
}
