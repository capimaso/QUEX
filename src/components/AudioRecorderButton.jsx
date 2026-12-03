import React, { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import toast from 'react-hot-toast'

const MAX_SECONDS = 60
const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']

function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

/*
  RF01.4: grava uma mensagem de áudio de até 1 minuto.
  Um toque começa, outro toque para e envia.
*/
export default function AudioRecorderButton({ onRecorded, disabled = false }) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const startedRef = useRef(0)

  const supported =
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia)

  useEffect(() => () => {
    window.clearInterval(timerRef.current)
    recorderRef.current?.stream?.getTracks().forEach(track => track.stop())
  }, [])

  if (!supported) return null

  const stop = () => {
    window.clearInterval(timerRef.current)
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = TYPES.find(type => window.MediaRecorder.isTypeSupported?.(type)) || ''
      const recorder = new window.MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      chunksRef.current = []

      recorder.ondataavailable = event => {
        if (event.data?.size) chunksRef.current.push(event.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop())
        setRecording(false)
        const duration = Math.max(1, Math.round((Date.now() - startedRef.current) / 1000))
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType || 'audio/webm' })
        if (!blob.size) return
        const base64 = await toBase64(blob)
        onRecorded?.({ base64, mime: blob.type, duration: Math.min(duration, MAX_SECONDS) })
      }

      recorderRef.current = recorder
      startedRef.current = Date.now()
      setSeconds(0)
      recorder.start()
      setRecording(true)

      timerRef.current = window.setInterval(() => {
        const elapsed = Math.round((Date.now() - startedRef.current) / 1000)
        setSeconds(elapsed)
        if (elapsed >= MAX_SECONDS) stop()
      }, 250)
    } catch {
      toast.error('Permita o uso do microfone para gravar um áudio.')
    }
  }

  return (
    <button
      type="button"
      onClick={recording ? stop : start}
      disabled={disabled}
      aria-label={recording ? `Parar e enviar áudio (${seconds} s)` : 'Gravar mensagem de áudio'}
      aria-pressed={recording}
      className={`quex-press inline-flex h-12 shrink-0 items-center gap-2 rounded-[10px] border px-3 text-[0.9375rem] font-medium disabled:opacity-50 ${
        recording ? 'border-red-300 bg-red-50 text-red-700' : 'border-gray-300 bg-surface text-brand'
      }`}
    >
      {recording ? <Square className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
      <span className={recording ? '' : 'sr-only sm:not-sr-only'}>
        {recording ? `${seconds}s` : 'Áudio'}
      </span>
    </button>
  )
}
