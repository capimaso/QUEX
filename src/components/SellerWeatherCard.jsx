import React, { useEffect, useState } from 'react'
import { CloudLightning, CloudRain, Sun, Waves, Wind } from 'lucide-react'
import { getSellerWeather } from '@/api/commerce'

const STYLE = {
  favoravel: { Icon: Sun, box: 'border-green-200 bg-green-50', text: 'text-green-800' },
  desfavoravel: { Icon: CloudRain, box: 'border-amber-200 bg-amber-50', text: 'text-amber-900' },
  tempestade: { Icon: CloudLightning, box: 'border-red-200 bg-red-50', text: 'text-red-800' },
}

/*
  RF01.7: mostra ao vendedor se o tempo está favorável para pesca,
  desfavorável ou com tempestade, na localização do endereço dele.
*/
export default function SellerWeatherCard() {
  const [weather, setWeather] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getSellerWeather()
      .then(data => active && setWeather(data))
      .catch(err => active && setError(err.message || 'Previsão indisponível agora.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  if (loading) {
    return (
      <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-5" aria-busy="true">
        <p className="text-[0.9375rem] text-gray-500">Consultando as condições do tempo…</p>
      </section>
    )
  }

  if (error || !weather) {
    return (
      <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-5">
        <h2 className="font-semibold text-brand">Condições do tempo</h2>
        <p className="mt-1 text-[0.9375rem] text-gray-500">{error || 'Previsão indisponível agora.'}</p>
      </section>
    )
  }

  const style = STYLE[weather.status] || STYLE.favoravel
  const Icon = style.Icon

  return (
    <section className={`mb-6 rounded-2xl border p-5 ${style.box}`} aria-labelledby="clima-titulo">
      <div className="flex flex-wrap items-start gap-4">
        <Icon className={`h-9 w-9 shrink-0 ${style.text}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-600">Condições do tempo agora</p>
          <h2 id="clima-titulo" className={`text-xl font-bold ${style.text}`}>{weather.label}</h2>
          <p className={`mt-1 text-[0.9375rem] ${style.text}`}>
            {weather.reasons?.length ? weather.reasons.join(', ') : ''}
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-4 text-center text-sm text-gray-700">
          <div>
            <dt className="flex items-center justify-center gap-1"><Wind className="h-4 w-4" aria-hidden="true" />Vento</dt>
            <dd className="font-semibold tabular-nums">{Math.round(weather.wind_kmh)} km/h</dd>
          </div>
          <div>
            <dt className="flex items-center justify-center gap-1"><Waves className="h-4 w-4" aria-hidden="true" />Ondas</dt>
            <dd className="font-semibold tabular-nums">{weather.wave_m == null ? '—' : `${weather.wave_m.toFixed(1)} m`}</dd>
          </div>
          <div>
            <dt>Temperatura</dt>
            <dd className="font-semibold tabular-nums">{weather.temperature_c == null ? '—' : `${Math.round(weather.temperature_c)} °C`}</dd>
          </div>
        </dl>
      </div>
      <p className="mt-3 text-xs text-gray-500">Fonte: {weather.source}. Use como referência; confira sempre as condições no local.</p>
    </section>
  )
}
