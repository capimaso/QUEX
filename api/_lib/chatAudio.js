import { randomUUID } from 'node:crypto'
import { getSupabaseUrl } from './db.js'

// RF01.4: áudios do chat ficam no bucket privado "chat-audio"
// (criado em supabase/modulo16_rf_finais.sql) e são servidos por URL assinada.
const BUCKET = 'chat-audio'
const MAX_BYTES = 1.5 * 1024 * 1024
const EXT = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/aac': 'aac',
}

export const CHAT_TTL_HOURS = 48
export const AUDIO_URL_TTL_SECONDS = 3600

function headers(extra = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra }
}

export function parseAudio(body) {
  const mime = String(body?.audio_mime || '').split(';')[0].trim().toLowerCase()
  const base64 = String(body?.audio_base64 || '').replace(/^data:[^,]*,/, '')

  if (!base64) return null

  if (!EXT[mime]) {
    const error = new Error('Formato de áudio não suportado.')
    error.status = 400
    throw error
  }

  const buffer = Buffer.from(base64, 'base64')

  if (!buffer.length || buffer.length > MAX_BYTES) {
    const error = new Error('O áudio pode ter no máximo 1 minuto.')
    error.status = 400
    throw error
  }

  return { mime, buffer, ext: EXT[mime] }
}

export async function uploadChatAudio(chatId, audio) {
  const path = `${Number(chatId)}/${randomUUID()}.${audio.ext}`
  const response = await fetch(
    `${getSupabaseUrl()}/storage/v1/object/${BUCKET}/${path}`,
    {
      method: 'POST',
      headers: headers({ 'Content-Type': audio.mime, 'x-upsert': 'false' }),
      body: audio.buffer,
    }
  )

  if (!response.ok) {
    const error = new Error('Não foi possível enviar o áudio agora.')
    error.status = 502
    throw error
  }

  return path
}

export async function signedAudioUrl(path) {
  if (!path) return ''
  try {
    const response = await fetch(
      `${getSupabaseUrl()}/storage/v1/object/sign/${BUCKET}/${path}`,
      {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json' }),
        // Link curto: quem copiar o endereço não ouve o áudio por muito tempo.
        body: JSON.stringify({ expiresIn: AUDIO_URL_TTL_SECONDS }),
      }
    )
    if (!response.ok) return ''
    const data = await response.json()
    const signed = data?.signedURL || data?.signedUrl || ''
    return signed ? `${getSupabaseUrl()}/storage/v1${signed.startsWith('/') ? '' : '/'}${signed}` : ''
  } catch {
    return ''
  }
}
