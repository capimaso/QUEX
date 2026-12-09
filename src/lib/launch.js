/*
  Pré-lançamento: enquanto VITE_SIGNUPS_OPEN não for "true", a tela de cadastro
  mostra o aviso de "em breve". O servidor faz a mesma checagem
  (api/_lib/launch.js), então a tela é só a parte visível da trava.
*/
export const SIGNUPS_OPEN =
  String(import.meta.env.VITE_SIGNUPS_OPEN ?? '').trim().toLowerCase() === 'true'
