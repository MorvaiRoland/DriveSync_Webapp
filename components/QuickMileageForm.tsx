'use client'

import { useState } from 'react'
import { CheckCircle2, AlertCircle, Gauge, ChevronDown } from 'lucide-react'
import { logCurrentMileage } from '@/app/actions'

interface Car {
  id: string | number
  make: string
  model: string
  mileage?: number | null
}

export default function QuickMileageForm({ cars, latestCarId }: { cars: Car[], latestCarId: string | null }) {
  const [selectedCarId, setSelectedCarId] = useState<string>(String(latestCarId || (cars[0]?.id ?? '')))
  const [mileageInput, setMileageInput] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const selectedCar = cars.find(c => String(c.id) === String(selectedCarId))

  const handleSubmit = async (formData: FormData) => {
    setError(null)
    setSuccess(null)
    setLoading(true)
    const newMileage = parseInt(formData.get('current_mileage') as string)
    if (selectedCar && newMileage < (selectedCar.mileage ?? 0)) {
      setError(`A km nem lehet kevesebb, mint a jelenlegi (${(selectedCar.mileage ?? 0).toLocaleString()} km)!`)
      setLoading(false)
      return
    }
    try {
      const result = await logCurrentMileage(formData)
      if (result?.error) setError(result.error)
      else if (result?.success) { setSuccess(result.message || 'Sikeres mentés!'); setMileageInput('') }
    } catch {
      setError('Váratlan hiba történt.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative h-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#151515]/80 p-5 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl">

      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-amber-300/15 bg-amber-300/10">
          <Gauge className="h-5 w-5 text-amber-200" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Kilométeróra rögzítése</h3>
          <p className="mt-0.5 text-xs text-white/40">
            {selectedCar ? `Jelenlegi: ${(selectedCar.mileage ?? 0).toLocaleString()} km` : 'Válassz autót'}
          </p>
        </div>
      </div>

      {/* Form */}
      <form action={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        {/* Car selector */}
        <div className="relative flex-1">
          <select
            name="car_id"
            value={selectedCarId}
            onChange={(e) => { setSelectedCarId(e.target.value); setError(null); setSuccess(null) }}
            className="w-full pl-3 pr-8 py-2.5 rounded-xl text-sm font-medium outline-none appearance-none cursor-pointer transition-colors
              bg-white/80 dark:bg-white/5
              border border-slate-200 dark:border-white/10
              text-slate-900 dark:text-white
              focus:border-amber-300"
          >
            {cars.map((car) => (
              <option key={car.id} value={car.id} className="bg-[#111111] text-white">
                {car.make} {car.model}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>

        {/* Mileage input */}
        <div className="relative">
          <input
            type="number"
            name="current_mileage"
            value={mileageInput}
            onChange={(e) => { setMileageInput(e.target.value); setError(null); setSuccess(null) }}
            placeholder="Új km..."
            required
            className={`w-full sm:w-32 pl-3 pr-8 py-2.5 rounded-xl text-sm font-bold font-mono outline-none transition-colors
              bg-white/80 dark:bg-white/5
              text-white
              placeholder:text-white/30
              ${error ? 'border-red-400 dark:border-red-500' : 'border-white/10 focus:border-amber-300'}
              border`}
          />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold uppercase text-white/35">KM</span>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="flex flex-shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-600 px-5 py-2.5 text-sm font-semibold text-black shadow-md shadow-amber-500/15 transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
        >
          {loading
            ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            : <CheckCircle2 className="w-4 h-4" />
          }
          <span>{loading ? 'Mentés...' : 'Mentés'}</span>
        </button>
      </form>

      {/* Messages */}
      {error && (
        <div className="mt-3 text-red-600 dark:text-red-400 text-xs font-medium flex items-center gap-2 bg-red-50 dark:bg-red-950/30 p-3 rounded-xl border border-red-200 dark:border-red-900/50">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}
      {success && (
        <div className="mt-3 text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {success}
        </div>
      )}
    </div>
  )
}