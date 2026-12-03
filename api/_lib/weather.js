// RF01.7: condições do tempo para pesca, a partir do Open-Meteo
// (serviço público, sem chave). Classificação simples e conservadora.

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const MARINE_URL = 'https://marine-api.open-meteo.com/v1/marine'

async function getJson(url, timeoutMs = 6000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

// Códigos WMO de tempestade (trovoada) e chuva forte.
const STORM_CODES = new Set([95, 96, 99])
const HEAVY_CODES = new Set([65, 67, 75, 82, 86])

export function classifyFishingWeather({ windKmh, gustKmh, waveM, code, precipitationMm }) {
  const reasons = []

  if (STORM_CODES.has(code) || gustKmh >= 60 || windKmh >= 50 || waveM >= 3) {
    if (STORM_CODES.has(code)) reasons.push('trovoadas na região')
    if (gustKmh >= 60) reasons.push(`rajadas de ${Math.round(gustKmh)} km/h`)
    if (waveM >= 3) reasons.push(`ondas de ${waveM.toFixed(1)} m`)
    return { status: 'tempestade', label: 'Tempestade', reasons }
  }

  if (windKmh >= 30 || gustKmh >= 45 || waveM >= 2 || HEAVY_CODES.has(code) || precipitationMm >= 5) {
    if (windKmh >= 30) reasons.push(`vento de ${Math.round(windKmh)} km/h`)
    if (gustKmh >= 45) reasons.push(`rajadas de ${Math.round(gustKmh)} km/h`)
    if (waveM >= 2) reasons.push(`ondas de ${waveM.toFixed(1)} m`)
    if (HEAVY_CODES.has(code) || precipitationMm >= 5) reasons.push('chuva forte')
    return { status: 'desfavoravel', label: 'Desfavorável para pesca', reasons }
  }

  return { status: 'favoravel', label: 'Favorável para pesca', reasons: ['vento fraco e mar calmo'] }
}

export async function fishingWeather(lat, lng) {
  const coords = `latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}`

  const [forecast, marine] = await Promise.all([
    getJson(`${FORECAST_URL}?${coords}&current=temperature_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&wind_speed_unit=kmh&timezone=auto`),
    getJson(`${MARINE_URL}?${coords}&current=wave_height&timezone=auto`),
  ])

  const current = forecast?.current
  if (!current) {
    const error = new Error('Não foi possível consultar a previsão do tempo agora.')
    error.status = 503
    throw error
  }

  const values = {
    windKmh: Number(current.wind_speed_10m || 0),
    gustKmh: Number(current.wind_gusts_10m || 0),
    code: Number(current.weather_code || 0),
    precipitationMm: Number(current.precipitation || 0),
    waveM: Number(marine?.current?.wave_height ?? 0),
  }

  return {
    ...classifyFishingWeather(values),
    temperature_c: current.temperature_2m == null ? null : Number(current.temperature_2m),
    wind_kmh: values.windKmh,
    gust_kmh: values.gustKmh,
    wave_m: marine?.current?.wave_height == null ? null : values.waveM,
    precipitation_mm: values.precipitationMm,
    updated_at: current.time || null,
    source: 'Open-Meteo',
  }
}
