'use client'

import React, { useState, useEffect } from 'react'
import { MapPin, Droplets, Wind } from 'lucide-react'

// =============================================
// WEATHER WIDGET – Glass, light/dark ready
// =============================================
export function WeatherWidget({ compact = false }: { compact?: boolean }) {
  const [weather, setWeather] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [city, setCity] = useState('Helyzet...')

  useEffect(() => {
    let isMounted = true
    let timeoutId: NodeJS.Timeout

    const fetchWeather = async (lat: number, lon: number) => {
      try {
        const [weatherRes, cityRes] = await Promise.allSettled([
          fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day,relative_humidity_2m,wind_speed_10m&timezone=auto`),
          fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=hu`)
        ])

        if (weatherRes.status === 'fulfilled' && weatherRes.value.ok) {
          const d = await weatherRes.value.json()
          if (isMounted) setWeather(d.current)
        }
        if (cityRes.status === 'fulfilled' && cityRes.value.ok) {
          const d = await cityRes.value.json()
          if (isMounted) setCity(d.city || d.locality || 'Helyi időjárás')
        }
      } catch {
        if (isMounted) setError(true)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    const fallback = () => {
      if (isMounted) { fetchWeather(47.4979, 19.0402); setCity('Budapest') }
    }

    // ⚡ OPTIMALIZÁCIÓ: sessionStorage cache – csak egyszer kérjük be a pozíciót
    try {
      const cached = sessionStorage.getItem('ds_geo')
      if (cached) {
        const { lat, lon, ts } = JSON.parse(cached)
        // 30 percig érvényes a cache
        if (Date.now() - ts < 30 * 60 * 1000) {
          fetchWeather(lat, lon)
          return () => { isMounted = false }
        }
      }
    } catch {
      // sessionStorage nem elérhető (pl. private mode) – továbblépünk
    }

    if ('geolocation' in navigator) {
      // ⚡ OPTIMALIZÁCIÓ: 5000ms → 2000ms timeout
      timeoutId = setTimeout(fallback, 2000)
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(timeoutId)
          const lat = pos.coords.latitude
          const lon = pos.coords.longitude
          // Cache-eljük a pozíciót 30 percre
          try {
            sessionStorage.setItem('ds_geo', JSON.stringify({ lat, lon, ts: Date.now() }))
          } catch { /* ignore */ }
          fetchWeather(lat, lon)
        },
        () => { clearTimeout(timeoutId); fallback() },
        { timeout: 2000, maximumAge: 1800000 } // maximumAge: 30 perc
      )
    } else {
      fallback()
    }

    return () => { isMounted = false; clearTimeout(timeoutId) }
  }, [])


  // Weather emoji + description
  const getWeatherInfo = (code: number, isDay: number) => {
    if (code === 0) return { emoji: isDay ? '☀️' : '🌙', desc: isDay ? 'Derült' : 'Tiszta éj' }
    if ([1, 2].includes(code)) return { emoji: '⛅', desc: 'Részben felhős' }
    if (code === 3) return { emoji: '☁️', desc: 'Borult' }
    if ([45, 48].includes(code)) return { emoji: '🌫️', desc: 'Köd' }
    if ([51, 53, 55, 56, 57].includes(code)) return { emoji: '🌦️', desc: 'Szitálás' }
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { emoji: '🌧️', desc: 'Eső' }
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { emoji: '❄️', desc: 'Hó' }
    if ([95, 96, 99].includes(code)) return { emoji: '⛈️', desc: 'Zivatar' }
    return { emoji: '🌤️', desc: 'Változékony' }
  }

  if (loading) {
    if (compact) {
      return (
        <span aria-label="Időjárás betöltése" className="inline-flex h-9 min-w-[4.5rem] items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3">
          <span className="h-4 w-4 animate-pulse rounded-full bg-amber-300/20" />
          <span className="text-xs font-semibold text-white/40">--°</span>
        </span>
      )
    }

    return (
      <div className="min-h-[15rem] animate-pulse rounded-[1.75rem] border border-white/10 bg-[#151515]/80 p-6 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl">
        <div className="mb-4 h-4 w-24 rounded-full bg-amber-300/10" />
        <div className="mb-3 h-12 w-20 rounded-2xl bg-white/[0.06]" />
        <div className="h-3 w-28 rounded-full bg-white/[0.06]" />
      </div>
    )
  }

  if (error || !weather) {
    if (compact) {
      return (
        <span role="img" aria-label="Időjárás nem elérhető" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/40">
          <span aria-hidden="true">☁️</span> --°
        </span>
      )
    }

    return (
      <div className="flex min-h-[15rem] items-center justify-center rounded-[1.75rem] border border-white/10 bg-[#151515]/80 p-6 text-center text-sm text-white/45 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl">
        Időjárás nem elérhető
      </div>
    )
  }

  const { emoji, desc } = getWeatherInfo(weather.weather_code, weather.is_day)

  if (compact) {
    return (
      <span
        role="img"
        aria-label={`${city}, ${Math.round(weather.temperature_2m)}°, ${desc}`}
        title={`${city} · ${desc}`}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-amber-300/15 bg-amber-300/[0.05] px-2.5 text-xs font-semibold text-amber-100"
      >
        <span aria-hidden="true" className="text-sm">{emoji}</span>
        <span>{Math.round(weather.temperature_2m)}°</span>
        <span className="hidden max-w-24 truncate text-[10px] font-medium text-white/40 lg:inline">{city}</span>
      </span>
    )
  }

  return (
    <div className="relative h-full min-h-[15rem] overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#191919] via-[#111111] to-[#1d170a] p-6 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl">
      <div aria-hidden="true" className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-gradient-to-br from-amber-300/15 to-yellow-500/[0.06] blur-2xl" />
      <div aria-hidden="true" className="absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-amber-200/[0.05] blur-2xl" />

      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/50">
            <MapPin className="h-3.5 w-3.5 text-amber-300" />
          {city}
          </div>
          <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-white/45">
            {weather.is_day ? 'Nappal' : 'Éjszaka'}
          </span>
        </div>

        <div className="flex items-end gap-4">
          <span className="text-6xl font-light leading-none tracking-tighter text-amber-100">
            {Math.round(weather.temperature_2m)}°
          </span>
          <div className="pb-1">
            <div className="mb-1 text-3xl">{emoji}</div>
            <div className="text-sm font-semibold text-white/70">{desc}</div>
          </div>
        </div>

        <div className="mt-5 flex gap-4 border-t border-white/[0.08] pt-3.5 text-xs font-medium text-white/45">
          {weather.relative_humidity_2m !== undefined && (
            <span className="flex items-center gap-1">
              <Droplets className="h-3.5 w-3.5 text-amber-300" />
              {weather.relative_humidity_2m}%
            </span>
          )}
          {weather.wind_speed_10m !== undefined && (
            <span className="flex items-center gap-1">
              <Wind className="h-3.5 w-3.5 text-amber-100/70" />
              {Math.round(weather.wind_speed_10m)} km/h
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

// =============================================
// FUEL WIDGET – Glass, light/dark ready
// =============================================
interface FuelPrices {
  petrol95: number | null
  diesel: number | null
  petrol100: number | null
}

export function FuelWidget() {
  const [prices, setPrices] = useState<FuelPrices>({ petrol95: null, diesel: null, petrol100: null })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchFuelPrices = async () => {
      // ⚡ OPTIMALIZÁCIÓ: localStorage cache – 4 óráig érvényes
      try {
        const cached = localStorage.getItem('ds_fuel')
        if (cached) {
          const { data, ts } = JSON.parse(cached)
          if (Date.now() - ts < 4 * 60 * 60 * 1000) {
            setPrices(data)
            setLoading(false)
            return
          }
        }
      } catch { /* ignore */ }

      try {
        const res = await fetch('/api/fuel')
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data) && data.length >= 2) {
            const prices = {
              petrol95: data[0]?.price || 568,
              diesel: data[1]?.price || 579,
              petrol100: data[2]?.price || 623,
            }
            setPrices(prices)
            // Cache-eljük 4 órára
            try {
              localStorage.setItem('ds_fuel', JSON.stringify({ data: prices, ts: Date.now() }))
            } catch { /* ignore */ }
            return
          }
        }
        throw new Error('no data')
      } catch {
        setPrices({ petrol95: 568, diesel: 579, petrol100: 623 })
      } finally {
        setLoading(false)
      }
    }
    fetchFuelPrices()
  }, [])


  const fuels = [
    { key: '95', label: 'Benzin 95', price: prices.petrol95, color: 'text-amber-300', bg: 'bg-amber-300/10 border-amber-300/20' },
    { key: 'D', label: 'Gázolaj', price: prices.diesel, color: 'text-white/65', bg: 'bg-white/[0.05] border-white/10' },
    { key: '100', label: 'Prémium', price: prices.petrol100, color: 'text-yellow-200', bg: 'bg-yellow-300/[0.08] border-yellow-300/15' },
  ]

  return (
    <div className="h-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#151515]/80 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-300/10 text-amber-200">⛽</span>
          <h3 className="text-sm font-semibold text-white">Üzemanyagárak</h3>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-white/45">Ma</span>
      </div>
      <div className="space-y-2 p-4">
        {fuels.map((f) => (
          <div key={f.key} className="flex items-center justify-between rounded-xl px-1 py-1">
            <div className="flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-bold ${f.bg} ${f.color}`}>
                {f.key}
              </div>
              <span className="text-sm font-medium text-white/65">{f.label}</span>
            </div>
            {loading ? (
              <div className="h-4 w-14 animate-pulse rounded-full bg-white/10" />
            ) : (
              <span className={`font-mono text-sm font-semibold ${f.color}`}>
                {f.price?.toFixed(0)} <span className="text-[10px] font-sans text-white/35">Ft</span>
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="border-t border-white/[0.08] px-5 py-2.5">
        <a href="https://holtankoljak.hu" target="_blank" rel="noopener noreferrer"
          className="text-[10px] text-white/35 transition-colors hover:text-amber-200">
          Forrás: holtankoljak.hu
        </a>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <WeatherWidget />
      <FuelWidget />
    </div>
  )
}