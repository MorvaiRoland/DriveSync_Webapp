'use client'

import { Activity, BatteryCharging, Zap, RefreshCw, AlertTriangle, CheckCircle2, Droplets } from 'lucide-react'
import { resetServiceCounter } from '@/app/cars/[id]/actions' // Ellenőrizd az útvonalat!

interface CarHealthProps {
  car: any
  kmRemaining: number
  serviceIntervalKm: number
  oilLife: number // Ez a %-os érték a szervizig
}

export default function CarHealthWidget({ car, kmRemaining, serviceIntervalKm, oilLife }: CarHealthProps) {
  const isElectric = car.fuel_type === 'Elektromos';

  // --- ELEKTROMOS AUTÓ NÉZET ---
  if (isElectric) {
    // Becsült akku degradáció (egyszerű logika: évi 1-2% vagy km alapú)
    // Ez csak vizuális becslés, valós adathoz OBD kéne
    const estimatedBatteryHealth = Math.max(85, 100 - (car.mileage / 15000)); 
    
    return (
      <div className="relative overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#151515]/80 p-5 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-300/[0.08] blur-3xl" />

        <div className="relative z-10 mb-6 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-bold text-white">
            <Zap className="h-5 w-5 fill-amber-300/20 text-amber-200" />
            E-Drive Rendszer
          </h3>
          <form action={resetServiceCounter}>
             <input type="hidden" name="car_id" value={car.id.toString()} />
             <button className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/55 transition-colors hover:border-amber-300/25 hover:text-amber-100">
               Szerviz Reset
             </button>
          </form>
        </div>

        <div className="relative z-10 mb-6 flex items-center gap-6">
           <div className="flex-1 space-y-4">
              {/* Akkumulátor SOH (State of Health) */}
              <div>
                 <div className="mb-2 flex items-end justify-between">
                    <span className="text-xs font-bold uppercase text-white/45">Akku állapota (becsült)</span>
                    <span className="text-xl font-black text-amber-200">{estimatedBatteryHealth.toFixed(1)}%</span>
                 </div>
                 <div className="h-3 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-600" style={{ width: `${estimatedBatteryHealth}%` }}></div>
                 </div>
              </div>

              {/* Következő átvizsgálás */}
              <div className="grid grid-cols-2 gap-4">
                 <div className="rounded-xl border border-amber-300/15 bg-amber-300/[0.05] p-3">
                    <p className="mb-1 text-[10px] font-bold uppercase text-amber-200/65">Következő szerviz</p>
                    <p className={`font-bold ${kmRemaining > 0 ? 'text-white/90' : 'text-red-300'}`}>
                       {kmRemaining > 0 ? `${Math.round(kmRemaining).toLocaleString()} km` : 'Esedékes!'}
                    </p>
                 </div>
                 <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                    <p className="mb-1 text-[10px] font-bold uppercase text-white/40">Ciklus</p>
                    <p className="font-bold text-white/85">{serviceIntervalKm.toLocaleString()} km</p>
                 </div>
              </div>
           </div>
        </div>

        <div className="relative z-10 flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
           <BatteryCharging className="mt-0.5 h-5 w-5 text-amber-200/70" />
           <div>
              <p className="text-xs font-bold text-white/80">Átvizsgálási emlékeztető</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-white/45">
                 Az elektromos autóknál nincs olajcsere, de a fékfolyadék, hűtőközeg és a futómű ellenőrzése kritikus a megadott intervallumban.
              </p>
           </div>
        </div>
      </div>
    );
  }

  // --- HAGYOMÁNYOS / HIBRID AUTÓ NÉZET (Eredeti design) ---
  const safeOilLife = Math.min(100, Math.max(0, oilLife));
  let colorClass = 'text-emerald-300';
  let trackColor = 'bg-emerald-400';
  if (safeOilLife < 20) { colorClass = 'text-red-300'; trackColor = 'bg-red-400'; }
  else if (safeOilLife < 50) { colorClass = 'text-amber-200'; trackColor = 'bg-amber-300'; }

  return (
    <div className="rounded-[1.6rem] border border-white/10 bg-[#151515]/80 p-5 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl sm:p-6">
        <div className="mb-6 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-bold text-white">
               <Droplets className="h-5 w-5 text-amber-200" />
               Motor & Olaj
            </h3>
            <form action={resetServiceCounter}>
                <input type="hidden" name="car_id" value={car.id.toString()} />
                <button className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/55 transition-colors hover:border-amber-300/25 hover:text-amber-100">
                   Nullázás
                </button>
            </form>
        </div>
        <div className="mb-8 flex items-center gap-6">
            <div className="flex-1 space-y-4">
                <div>
                    <div className="mb-2 flex items-end justify-between">
                            <span className="text-xs font-bold uppercase text-white/45">Olaj élettartama</span>
                            <span className={`text-xl font-black ${colorClass}`}>{Math.round(safeOilLife)}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div className={`h-full rounded-full transition-all duration-1000 ${trackColor}`} style={{ width: `${safeOilLife}%` }}></div>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-2">
                        <div className="rounded-xl border border-amber-300/15 bg-amber-300/[0.05] p-3">
                            <p className="text-[10px] font-bold uppercase text-amber-200/65">Még megtehető</p>
                            <p className={`font-bold ${kmRemaining > 0 ? 'text-white/90' : 'text-red-300'}`}>{kmRemaining > 0 ? `${Math.round(kmRemaining).toLocaleString()} km` : 'Túlfutás!'}</p>
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                            <p className="text-[10px] font-bold uppercase text-white/40">Ciklus</p>
                            <p className="font-bold text-white/85">{serviceIntervalKm.toLocaleString()} km</p>
                        </div>
                </div>
            </div>
        </div>
        
        {/* Alsó infó sáv */}
        <div className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
           <Activity className="mt-0.5 h-5 w-5 text-amber-200/70" />
           <div>
              <p className="text-xs font-bold text-white/80">Szervizintervallum</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-white/45">
                 A rendszer a futott kilométer alapján számolja az olajcserét. Ha elérte a 0-t, azonnal szerviz szükséges.
              </p>
           </div>
        </div>
    </div>
  )
}