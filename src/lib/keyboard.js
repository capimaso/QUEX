// Enter envia a mensagem; Shift+Enter pula linha.
// Não envia durante a composição de acentos (IME) nem se o botão de
// enviar estiver desativado (mensagem vazia ou envio em andamento).
export function submitOnEnter(event) {
  if (event.key !== 'Enter' || event.shiftKey) return
  if (event.nativeEvent?.isComposing || event.keyCode === 229) return

  event.preventDefault()

  const form = event.currentTarget.form
  if (!form) return

  const submit = form.querySelector('[type="submit"]')
  if (submit?.disabled) return

  form.requestSubmit(submit || undefined)
}
