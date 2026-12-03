import React, { useEffect, useRef, useState } from 'react'
import { Loader2, Pause, Play } from 'lucide-react'

const BARS = [6, 10, 14, 9, 16, 12, 7, 13, 17, 11, 8, 15, 10, 6, 12, 16, 9, 13, 7, 11, 14, 8, 10, 5]

function clock(seconds) {
  const value = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
}

/*
  RF01.4: player de mensagem de áudio no estilo do balão do chat.
  O áudio gravado no navegador (webm) costuma vir sem duração no arquivo,
  então usamos a duração registrada no envio quando o navegador não sabe.
*/
export default function AudioMessage({ src, duration = null, mine = false }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [current, setCurrent] = useState(0)
  const [total, setTotal] = useState(Number(duration) || 0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return undefined

    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setTotal(audio.duration)
    }
    const onTime = () => {
      setCurrent(audio.currentTime)
      onMeta()
    }
    const onPlay = () => { setPlaying(true); setLoading(false) }
    const onPause = () => setPlaying(false)
    const onEnded = () => { setPlaying(false); setCurrent(0) }
    const onWaiting = () => setLoading(true)
    const onCanPlay = () => setLoading(false)

    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('durationchange', onMeta)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('waiting', onWaiting)
    audio.addEventListener('canplay', onCanPlay)

    return () => {
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('durationchange', onMeta)
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('waiting', onWaiting)
      audio.removeEventListener('canplay', onCanPlay)
    }
  }, [])

  const toggle = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      return
    }
    try {
      setLoading(true)
      await audio.play()
    } catch {
      setLoading(false)
    }
  }

  const seek = event => {
    const audio = audioRef.current
    if (!audio || !total) return
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    audio.currentTime = ratio * total
    setCurrent(audio.currentTime)
  }

  const progress = total ? Math.min(1, current / total) : 0
  const filled = Math.round(progress * BARS.length)

  // Cores em style: o modo escuro legado troca classes como bg-white por seletor.
  const button = mine
    ? { background: '#FFFFFF', color: '#0D1273' }
    : { background: '#0D1273', color: '#FFFFFF' }
  const barOn = mine ? '#FFFFFF' : '#0D1273'
  const barOff = mine ? 'rgba(255,255,255,0.35)' : '#C8CBD8'
  const meta = mine ? 'rgba(255,255,255,0.8)' : '#585D72'
  const Icon = loading ? Loader2 : playing ? Pause : Play

  return (
    <div className="flex w-64 max-w-full items-center gap-3">
      <audio ref={audioRef} src={src} preload="metadata" className="hidden" />

      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pausar áudio' : 'Ouvir áudio'}
        style={button}
        className="quex-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      >
        <Icon className={`h-5 w-5 ${loading ? 'animate-spin' : ''} ${!playing && !loading ? 'translate-x-[1px]' : ''}`} aria-hidden="true" />
      </button>

      <div className="min-w-0 flex-1">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Posição do áudio"
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(current)}
          aria-valuetext={`${clock(current)} de ${clock(total)}`}
          onClick={seek}
          onKeyDown={event => {
            const audio = audioRef.current
            if (!audio || !total) return
            if (event.key === 'ArrowRight') audio.currentTime = Math.min(total, audio.currentTime + 5)
            if (event.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 5)
          }}
          className="flex h-8 cursor-pointer items-center gap-[3px]"
        >
          {BARS.map((height, index) => (
            <span
              key={index}
              className="w-[3px] rounded-full"
              style={{ height, background: index < filled ? barOn : barOff }}
              aria-hidden="true"
            />
          ))}
        </div>
        <p className="mt-0.5 text-xs tabular-nums" style={{ color: meta }}>
          {playing || current > 0 ? clock(current) : clock(total)}
        </p>
      </div>
    </div>
  )
}
