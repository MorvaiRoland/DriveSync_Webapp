'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Fuel, Wrench, Bell, Map, Package,
  Disc, Snowflake, Sun, Wallet, Banknote,
  Plus, Trash2, Gauge, History,
  CarFront, Zap, TrendingUp, TrendingDown,
  Activity, Pencil, AlertCircle,
  ShieldCheck, CalendarDays
} from 'lucide-react'
import { deleteEvent, deleteReminder } from './actions'
import DocumentManager from './DocumentManager'
import ExportMenu from '@/components/ExportMenu'
import VignetteManager from '@/components/VignetteManager'
import dynamic from 'next/dynamic'
import CarHealthWidget from '@/components/CarHealthWidget'

const AnalyticsCharts = dynamic(() => import('@/components/AnalyticsCharts'), { ssr: false })

// ──────────────────────────────────────────
// CONFIGURATION & HELPERS
// ──────────────────────────────────────────
const formatNumber = (val: number) =>
  new Intl.NumberFormat('hu-HU').format(val)

const getExpiryStatus = (dateString: string | null) => {
  if (!dateString) return { label: 'Nincs megadva', status: 'Nincs megadva', alert: false }
  const today = new Date()
  const expiry = new Date(dateString)
  const diffTime = expiry.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  if (diffDays < 0) return { label: 'Lejárt!', status: `${Math.abs(diffDays)} napja`, alert: true }
  if (diffDays < 30) return { label: 'Lejáróban', status: `${diffDays} nap`, alert: true }
  return { label: 'Érvényes', status: expiry.toLocaleDateString('hu-HU'), alert: false }
}

function Glass({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`
      border border-white/10 bg-[#151515]/80
      shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl
      ${className}
    `}>
      {children}
    </div>
  )
}

// ──────────────────────────────────────────
// CLIENT SIDE DASHBOARD WRAPPER
// ──────────────────────────────────────────
export default function CarDetailsClient({
  car,
  events,
  reminders,
  tires,
  docs,
  vignettes,
  hasEditAccess,
}: any) {
  const [logFilter, setLogFilter] = useState<'all' | 'fuel' | 'service' | 'other'>('all')

  const carIdString = car.id.toString()
  const isElectric = car.fuel_type === 'Elektromos'
  const unit = isElectric ? 'kWh' : 'L'

  // Totals calculations
  const totalCost = events.reduce((sum: number, e: any) => sum + (e.cost || 0), 0)
  const serviceCost = events.filter((e: any) => e.type === 'service').reduce((sum: number, e: any) => sum + (e.cost || 0), 0)
  const fuelCost = events.filter((e: any) => e.type === 'fuel').reduce((sum: number, e: any) => sum + (e.cost || 0), 0)

  const fuelEvents = events.filter((e: any) => e.type === 'fuel' && e.mileage && e.liters).sort((a: any, b: any) => a.mileage - b.mileage)
  let avgConsumption = 'Nincs adat'

  if (fuelEvents.length >= 2) {
    const totalLiters = fuelEvents.reduce((sum: number, e: any) => sum + (e.liters || 0), 0) - (fuelEvents[0].liters || 0)
    const distanceDelta = fuelEvents[fuelEvents.length - 1].mileage - fuelEvents[0].mileage
    if (distanceDelta > 0) avgConsumption = `${((totalLiters / distanceDelta) * 100).toFixed(1)} ${unit}`
  }

  // Service Interval Calculations
  const serviceIntervalKm = car.service_interval_km || (isElectric ? 30000 : 15000)
  let baseKm = car.last_service_mileage || 0
  const lastServiceEvent = events.find((e: any) => e.type === 'service')
  if (lastServiceEvent && lastServiceEvent.mileage > baseKm) baseKm = lastServiceEvent.mileage
  if (baseKm === 0) baseKm = car.mileage

  const nextServiceKm = baseKm + serviceIntervalKm
  const kmRemaining = nextServiceKm - car.mileage
  const kmSinceService = car.mileage - baseKm

  let healthStatus = { text: 'Kiváló', color: 'text-emerald-200 bg-emerald-400/10 border-emerald-300/20', dot: 'bg-emerald-300' }
  if (kmRemaining <= 0) healthStatus = { text: 'Szerviz esedékes', color: 'text-red-200 bg-red-400/10 border-red-300/20', dot: 'bg-red-300 animate-pulse' }
  else if (kmRemaining < 2000) healthStatus = { text: 'Hamarosan esedékes', color: 'text-amber-200 bg-amber-300/10 border-amber-300/20', dot: 'bg-amber-300' }

  const percentageUsed = Math.min(100, Math.max(0, (kmSinceService / serviceIntervalKm) * 100))
  const oilLife = 100 - percentageUsed
  const motStatus = getExpiryStatus(car.mot_expiry)
  const insuranceStatus = getExpiryStatus(car.insurance_expiry)

  const healthProps = { car, oilLife, kmSinceService, serviceIntervalKm, kmRemaining, motStatus, insuranceStatus }
  const techProps = { car, avgConsumption, hasEditAccess }
  const costProps = { total: totalCost, fuel: fuelCost, service: serviceCost, isElectric }

  // Filtered log
  const filteredEventsList = events.filter((e: any) => {
    if (logFilter === 'all') return true
    if (logFilter === 'fuel') return e.type === 'fuel'
    if (logFilter === 'service') return e.type === 'service'
    return e.type !== 'fuel' && e.type !== 'service'
  })

  return (
    <div className="space-y-5 sm:space-y-7">
      <section className="group relative isolate h-[min(76vh,650px)] min-h-[460px] overflow-hidden rounded-[1.8rem] border border-white/10 bg-[#111111] shadow-[0_24px_70px_rgba(0,0,0,0.55)] sm:min-h-[520px] sm:rounded-[2.25rem]">
        {car.image_url ? (
          <Image
            src={car.image_url}
            alt={`${car.make} ${car.model}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1280px"
            className="object-cover object-[center_45%] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            priority
            quality={90}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_55%_30%,rgba(245,158,11,0.16),transparent_38%),linear-gradient(145deg,#191919,#080808)]">
            <CarFront className="h-32 w-32 text-amber-200/20 sm:h-48 sm:w-48" strokeWidth={0.8} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-transparent to-transparent" />

        <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-7 lg:p-9">
          <div className="flex items-start justify-between gap-3">
            <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-xl ${healthStatus.color}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${healthStatus.dot}`} />
              {healthStatus.text}
            </span>
            <div className="flex items-center gap-2">
              {hasEditAccess && <ExportMenu car={car} events={events} />}
              {hasEditAccess && (
                <Link
                  href={`/cars/${car.id}/edit`}
                  aria-label="Autó adatainak szerkesztése"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/80 shadow-lg transition hover:border-amber-200/40 hover:bg-amber-300/10 hover:text-amber-100"
                >
                  <Pencil className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-8">
            <div className="min-w-0">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-amber-100/70">
                {car.year || 'Jármű adatlap'}{car.fuel_type ? ` · ${car.fuel_type}` : ''}
              </p>
              <h1 className="max-w-3xl text-4xl font-semibold leading-[0.98] tracking-tight text-white sm:text-5xl lg:text-7xl">
                {car.make}
                <span className="block font-light text-white/70">{car.model}</span>
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-white/60">
                {car.plate && <span className="rounded-lg border border-white/15 bg-black/35 px-3 py-1.5 font-mono tracking-[0.16em] text-white/85">{car.plate}</span>}
                {car.transmission && <span>{car.transmission}</span>}
                {car.color && <span>{car.color}</span>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:min-w-[26rem]">
              <div className="min-w-0 rounded-2xl border border-white/10 bg-black/45 p-3 backdrop-blur-xl sm:p-4">
                <Gauge className="mb-3 h-4 w-4 text-amber-200" />
                <p className="truncate text-[9px] font-semibold uppercase tracking-wider text-white/45">Kilométeróra</p>
                <p className="mt-1 truncate text-sm font-bold tabular-nums text-white sm:text-base">{formatNumber(car.mileage || 0)} <span className="text-[10px] font-medium text-white/45">km</span></p>
              </div>
              <div className="min-w-0 rounded-2xl border border-white/10 bg-black/45 p-3 backdrop-blur-xl sm:p-4">
                <Wrench className="mb-3 h-4 w-4 text-amber-200" />
                <p className="truncate text-[9px] font-semibold uppercase tracking-wider text-white/45">Következő szerviz</p>
                <p className={`mt-1 truncate text-sm font-bold tabular-nums sm:text-base ${kmRemaining <= 0 ? 'text-red-300' : 'text-white'}`}>
                  {kmRemaining <= 0 ? 'Esedékes' : `${formatNumber(kmRemaining)} km`}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl border border-white/10 bg-black/45 p-3 backdrop-blur-xl sm:p-4">
                <Activity className="mb-3 h-4 w-4 text-amber-200" />
                <p className="truncate text-[9px] font-semibold uppercase tracking-wider text-white/45">Átlagfogyasztás</p>
                <p className="mt-1 truncate text-sm font-bold text-white sm:text-base">{avgConsumption}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {hasEditAccess && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
          <Link href={`/cars/${carIdString}/events/new?type=fuel`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-yellow-600 px-3 text-xs font-bold uppercase tracking-wider text-black shadow-lg shadow-amber-500/10 transition hover:brightness-110 active:scale-[0.98]">
            {isElectric ? <Zap className="h-4 w-4" /> : <Fuel className="h-4 w-4" />}
            <span>{isElectric ? 'Töltés' : 'Tankolás'}</span>
          </Link>
          <Link href={`/cars/${carIdString}/events/new?type=service`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#151515]/80 px-3 text-xs font-bold uppercase tracking-wider text-white/75 transition hover:border-amber-300/25 hover:text-amber-100 active:scale-[0.98]">
            <Wrench className="h-4 w-4 text-amber-200" />
            <span>Szerviz</span>
          </Link>
          <Link href={`/cars/${carIdString}/reminders/new`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#151515]/80 px-3 text-xs font-bold uppercase tracking-wider text-white/75 transition hover:border-amber-300/25 hover:text-amber-100 active:scale-[0.98]">
            <Bell className="h-4 w-4 text-amber-200" />
            <span>Teendő</span>
          </Link>
          {hasEditAccess && (
            <Link href={`/cars/${carIdString}/trips`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#151515]/80 px-3 text-xs font-bold uppercase tracking-wider text-white/75 transition hover:border-amber-300/25 hover:text-amber-100 active:scale-[0.98]">
              <Map className="h-4 w-4 text-amber-200" />
              <span>Utak</span>
            </Link>
          )}
          <Link href={`/cars/${carIdString}/parts`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#151515]/80 px-3 text-xs font-bold uppercase tracking-wider text-white/75 transition hover:border-amber-300/25 hover:text-amber-100 active:scale-[0.98]">
            <Package className="h-4 w-4 text-amber-200" />
            <span>Alkatrészek</span>
          </Link>
        </div>
      )}

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(20rem,0.9fr)]">
        <div className="min-w-0 space-y-5">
          <CarHealthWidget {...healthProps} />

          <Glass className="rounded-[1.6rem] p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-200" />
              <h2 className="text-xs font-bold uppercase tracking-widest text-white">Érvényességek</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Műszaki vizsga', status: motStatus, icon: CalendarDays },
                { label: 'Biztosítás', status: insuranceStatus, icon: ShieldCheck },
              ].map(({ label, status, icon: Icon }) => {
                const expired = status.label === 'Lejárt!'
                const missing = status.label === 'Nincs megadva'
                const tone = expired
                  ? 'border-red-300/20 bg-red-400/[0.06] text-red-200'
                  : missing
                    ? 'border-white/[0.08] bg-white/[0.03] text-white/55'
                    : status.alert
                      ? 'border-amber-300/20 bg-amber-300/[0.05] text-amber-100'
                      : 'border-emerald-300/15 bg-emerald-300/[0.04] text-emerald-100'

                return (
                  <div key={label} className={`flex min-w-0 items-center gap-3 rounded-2xl border p-3.5 ${tone}`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/20">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase tracking-wider opacity-65">{label}</p>
                      <p className="mt-1 truncate text-sm font-semibold">{status.status}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </Glass>

          <div className="grid gap-5 md:grid-cols-2">
            <CostCard {...costProps} />
            <FuelTrackerCard events={events} isElectric={isElectric} carMileage={car.mileage} />
          </div>

          <AnalyticsCharts events={events} />
        </div>

        <aside className="min-w-0 space-y-5">
          {hasEditAccess && <RemindersList reminders={reminders} carId={carIdString} />}

          <Glass className="rounded-[1.6rem] p-5 sm:p-6">
            <TechnicalSpecs {...techProps} />
          </Glass>

          {hasEditAccess && vignettes.length > 0 && (
            <Glass className="rounded-[1.6rem] p-5 sm:p-6">
              <VignetteManager carId={carIdString} vignettes={vignettes} />
            </Glass>
          )}
          {hasEditAccess && (
            <Glass className="rounded-[1.6rem] p-5 sm:p-6">
              <TireHotelCard tires={tires} carMileage={car.mileage} carId={carIdString} />
            </Glass>
          )}
          {hasEditAccess && <DocumentManager carId={carIdString} documents={docs} />}
        </aside>
      </section>

      {/* ── TIMELINE LOG HISTORY (Full width at bottom) ── */}
      <Glass className="mt-1 overflow-hidden rounded-[1.7rem]">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] bg-white/[0.02] px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white">
              <History className="h-4 w-4 text-amber-200" /> Idővonal
            </h3>
            <p className="mt-0.5 text-[9px] font-bold text-white/40">Összes rögzített esemény és szervizmúlt</p>
          </div>

          {/* Timeline Filter Pills */}
          <div className="flex whitespace-nowrap rounded-xl border border-white/[0.06] bg-white/[0.04] p-1">
            {[
              { id: 'all', label: 'Összes' },
              { id: 'service', label: 'Szerviz' },
              { id: 'fuel', label: 'Tankolás' },
              { id: 'other', label: 'Egyéb' }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setLogFilter(f.id as any)}
                className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                  logFilter === f.id
                    ? 'bg-gradient-to-r from-amber-300 to-yellow-600 text-black shadow-sm'
                    : 'text-white/45 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[560px] overflow-y-auto p-4 pr-1 sm:p-5 sm:pr-1">
          {filteredEventsList.length > 0 ? (
            <div className="relative ml-3 space-y-5 border-l-2 border-white/[0.08]">
              {filteredEventsList.map((event: any) => (
                <div key={event.id} className="relative pl-6 group">
                  <div className={`absolute -left-[9px] top-3.5 h-4 w-4 rounded-full border-4 border-[#151515] ${
                    event.type === 'fuel' ? 'bg-amber-300' :
                    event.type === 'service' ? 'bg-yellow-600' : 'bg-white/35'
                  } shadow-sm`} />

                  <Glass className="relative overflow-hidden rounded-2xl transition-colors hover:border-amber-300/25">
                    <Link href={hasEditAccess ? `/cars/${carIdString}/events/${event.id}/edit` : '#'} className={`block p-4 ${!hasEditAccess && 'cursor-default'}`}>
                      <div className="flex justify-between items-start mb-2 pr-8">
                        <div>
                          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-0.5 block">
                            {new Date(event.event_date).toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' })}
                          </span>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{event.title}</h4>
                        </div>
                        <span className="font-mono font-bold text-xs text-slate-900 dark:text-white whitespace-nowrap">
                          {event.cost > 0 ? `-${event.cost.toLocaleString()} Ft` : '-'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-1"><Gauge className="w-3.5 h-3.5" /> {event.mileage.toLocaleString()} km</span>
                        {event.liters && (
                          <span className="flex items-center gap-1 text-amber-600 dark:text-amber-500"><Fuel className="w-3.5 h-3.5" /> {event.liters}L</span>
                        )}
                      </div>
                    </Link>

                    {hasEditAccess && (
                      <div className="absolute top-2.5 right-2.5">
                        <form action={deleteEvent}>
                          <input type="hidden" name="id" value={event.id} />
                          <input type="hidden" name="car_id" value={carIdString} />
                          <button
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-950/30 rounded-lg transition-all"
                            title="Bejegyzés törlése"
                            type="submit"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      </div>
                    )}
                  </Glass>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center flex flex-col items-center justify-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.05]">
                <AlertCircle className="w-6 h-6 text-slate-400" />
              </div>
              <h4 className="text-slate-900 dark:text-white font-bold text-xs">Nincs esemény</h4>
              <p className="text-slate-400 dark:text-slate-500 text-[10px] mt-0.5">Nincs rögzített esemény a megadott szűrésnek megfelelően.</p>
            </div>
          )}
        </div>
      </Glass>
    </div>
  )
}

// ──────────────────────────────────────────
// SUB-COMPONENTS
// ──────────────────────────────────────────

function CostCard({ total, fuel, service, isElectric }: any) {
  return (
    <Glass className="rounded-2xl p-5 flex flex-col justify-between h-full">
      <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white">
        <Wallet className="h-4 w-4 text-amber-200" />Költségek
      </h3>
      <div className="flex items-center gap-4 mb-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-300/15 bg-amber-300/[0.08] text-amber-200 shadow-inner">
          <Banknote className="w-6 h-6" />
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Összesen</p>
          <p className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{total.toLocaleString()} Ft</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <CostItem label={isElectric ? 'Töltés' : 'Üzemanyag'} value={fuel} icon={isElectric ? <Zap className="w-3.5 h-3.5" /> : <Fuel className="w-3.5 h-3.5" />} />
        <CostItem label="Szerviz" value={service} icon={<Wrench className="w-3.5 h-3.5" />} />
      </div>
    </Glass>
  )
}

function CostItem({ label, value, icon }: any) {
  return (
    <div className="bg-slate-900/5 dark:bg-white/5 p-2.5 rounded-xl border border-slate-200/50 dark:border-white/5">
      <div className="flex items-center gap-1.5 mb-1 text-slate-400">
        {icon}
        <span className="text-[9px] uppercase font-bold tracking-widest">{label}</span>
      </div>
      <p className="font-bold text-slate-800 dark:text-slate-200 text-xs font-mono">{value.toLocaleString()} Ft</p>
    </div>
  )
}

function RemindersList({ reminders, carId }: any) {
  return (
    <Glass className="rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-white/[0.02] px-4 py-3.5 sm:px-5">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            {reminders.length > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${reminders.length > 0 ? 'bg-red-500' : 'bg-slate-300 dark:bg-slate-700'}`} />
          </span>
          Teendők
        </h3>
        <Link href={`/cars/${carId}/reminders/new`} className="flex items-center gap-1 rounded-lg border border-amber-300/15 bg-amber-300/[0.07] px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-widest text-amber-100 shadow-sm transition-colors hover:bg-amber-300/[0.12]"><Plus className="h-3 w-3" /> Új</Link>
      </div>
      <div className="divide-y divide-slate-100/60 dark:divide-white/[0.04]">
        {reminders.length > 0 ? (
          reminders.map((rem: any) => (
            <div key={rem.id} className="p-3.5 flex items-center gap-3 hover:bg-black/5 dark:hover:bg-white/[0.01] transition-colors group">
              <div className="flex h-11 w-11 flex-shrink-0 flex-col items-center justify-center rounded-xl border border-amber-300/15 bg-amber-300/[0.08] text-amber-200">
                <span className="text-[8px] font-bold uppercase leading-none mb-0.5">{new Date(rem.due_date).toLocaleString('hu-HU', { month: 'short' }).replace('.', '')}</span>
                <span className="text-base font-black leading-none">{new Date(rem.due_date).getDate()}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-900 dark:text-slate-100 text-xs truncate">{rem.service_type}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">{rem.note || 'Nincs leírás'}</p>
              </div>
              <form action={deleteReminder}>
                <input type="hidden" name="id" value={rem.id} />
                <input type="hidden" name="car_id" value={carId} />
                <button className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
              </form>
            </div>
          ))
        ) : (
          <div className="p-6 text-center text-slate-400 dark:text-slate-500 text-xs italic">Minden teendő elvégezve.</div>
        )}
      </div>
    </Glass>
  )
}

function TechnicalSpecs({ car, avgConsumption, hasEditAccess }: any) {
  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' })
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-1">
        <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white">
          <Gauge className="h-4 w-4 text-amber-200" /> Specifikációk
        </h3>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
        <DataPoint label="Futásteljesítmény" value={car.mileage ? `${car.mileage.toLocaleString()} km` : '-'} />
        <DataPoint label="Évjárat" value={car.year} />
        <DataPoint label="Motor" value={car.engine_size ? `${car.engine_size} ccm` : '-'} />
        <DataPoint label="Teljesítmény" value={car.power_hp ? `${car.power_hp} LE` : '-'} />
        <DataPoint label="Váltó" value={car.transmission || '-'} />
        <DataPoint label="Üzemanyag" value={car.fuel_type || '-'} />
        <DataPoint label="Szín" value={car.color || '-'} />
        <DataPoint label="Átlagfogyasztás" value={avgConsumption === 'Nincs adat' ? '-' : avgConsumption} highlight />

        <div className="col-span-2 grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-white/5 pt-3">
          <DataPoint
            label="Műszaki vizsga"
            value={formatDate(car.mot_expiry)}
            className={car.mot_expiry && new Date(car.mot_expiry) < new Date() ? 'text-red-500 dark:text-red-400 font-bold' : ''}
          />
          <DataPoint
            label="Biztosítás"
            value={formatDate(car.insurance_expiry)}
          />
        </div>

        <div className="col-span-2 border-t border-slate-100 dark:border-white/5 pt-3">
          <DataPoint label="Alvázszám (VIN)" value={hasEditAccess ? (car.vin || 'Nincs megadva') : '*** BIZTONSÁGI OKOKBÓL REJTETT ***'} mono />
        </div>
      </div>
    </div>
  )
}

function DataPoint({ label, value, mono, capitalize, highlight, className = '' }: any) {
  return (
    <div className={`flex flex-col ${className}`}>
      <span className="mb-0.5 text-[8px] font-bold uppercase tracking-widest text-white/40">{label}</span>
      <span className={`text-xs font-bold ${mono ? 'font-mono text-[10px]' : ''} ${capitalize ? 'capitalize' : ''} ${highlight ? 'text-amber-200' : 'text-white/85'}`}>{value}</span>
    </div>
  )
}

function TireHotelCard({ tires, carMileage, carId }: any) {
  return (
    <div className="space-y-4 pt-1">
      <div className="flex justify-between items-center">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2">
          <Disc className="w-4 h-4 text-slate-400" /> Gumihotel
        </h3>
        <Link href={`/cars/${carId}/edit`} className="rounded-lg border border-amber-300/15 bg-amber-300/[0.07] px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-amber-100 transition-colors hover:bg-amber-300/[0.12]">Kezelés</Link>
      </div>
      <div className="space-y-2">
        {tires.length > 0 ? (
          tires.slice(0, 2).map((tire: any) => {
            let currentDistance = tire.total_distance
            if (tire.is_mounted) currentDistance += (carMileage - (tire.mounted_at_mileage || carMileage))
            return (
              <div key={tire.id} className={`flex items-center justify-between rounded-xl border p-2.5 ${tire.is_mounted ? 'border-amber-300/15 bg-amber-300/[0.06]' : 'border-white/[0.06] bg-white/[0.03]'}`}>
                <div className="flex items-center gap-3">
                  {tire.type === 'winter' ? <Snowflake className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{tire.brand}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">{currentDistance.toLocaleString()} km</p>
                  </div>
                </div>
                {tire.is_mounted && <span className="rounded border border-amber-300/15 bg-amber-300/[0.08] px-2 py-0.5 text-[8px] font-bold uppercase tracking-widest text-amber-100 shadow-sm">Aktív</span>}
              </div>
            )
          })
        ) : (
          <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-4 bg-slate-900/5 dark:bg-white/5 rounded-xl border border-dashed border-slate-200/50 dark:border-white/5">Nincs rögzített abroncs.</p>
        )}
      </div>
    </div>
  )
}

function FuelTrackerCard({ events, isElectric, carMileage }: { events: any[]; isElectric: boolean; carMileage: number }) {
  const fuelEvents = events
    .filter(e => e.type === 'fuel' && e.mileage && e.liters)
    .sort((a, b) => a.mileage - b.mileage)

  let totalLiters = 0
  let totalCost = 0
  const history = []

  for (let i = 0; i < fuelEvents.length; i++) {
    const current = fuelEvents[i]
    totalLiters += current.liters || 0
    totalCost += current.cost || 0

    const stats = {
      consumption: 0,
      distance: 0,
      pricePerUnit: (current.cost && current.liters) ? Math.round(current.cost / current.liters) : 0,
    }

    if (i > 0) {
      const prev = fuelEvents[i - 1]
      const distance = current.mileage - prev.mileage
      if (distance > 0) {
        stats.consumption = (current.liters / distance) * 100
        stats.distance = distance
      }
    }
    history.push({ ...current, ...stats })
  }

  const validSegments = history.filter(h => h.consumption > 0 && h.consumption < 50)
  const avgCons = validSegments.length > 0
    ? validSegments.reduce((sum, h) => sum + h.consumption, 0) / validSegments.length
    : 0

  const lastEvent = history[history.length - 1]
  const lastPricePerUnit = lastEvent ? lastEvent.pricePerUnit : 0
  const lastDistance = lastEvent ? lastEvent.distance : 0
  const displayHistory = [...history].reverse().slice(0, 4)

  const unit = isElectric ? 'kWh' : 'L'
  const themeColor = 'text-amber-200'
  const lightBg = 'border-amber-300/15 bg-amber-300/[0.06]'

  return (
    <Glass className="rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="p-5 pb-3">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="mb-1 text-[10px] font-bold uppercase tracking-widest text-white/45">
              Átlagfogyasztás
            </h3>
            <div className="flex items-baseline gap-1">
              <span className={`text-4xl font-bold tracking-tight ${themeColor}`}>
                {avgCons > 0 ? avgCons.toFixed(1) : '-'}
              </span>
              <span className="pl-1 text-xs font-bold uppercase tracking-wider text-white/40">
                {unit}/100km
              </span>
            </div>
          </div>
          <div className={`p-2.5 rounded-xl border ${lightBg} ${themeColor}`}>
            {isElectric ? <Zap className="w-5 h-5" /> : <Fuel className="w-5 h-5" />}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <SummaryBox label="Egységár" value={lastPricePerUnit > 0 ? `${lastPricePerUnit} Ft` : '-'} subLabel={`/${unit}`} />
          <SummaryBox label="Utolsó táv" value={lastDistance > 0 ? `${lastDistance} km` : '-'} subLabel="távolság" />
          <SummaryBox label="Összesen" value={`${(totalCost / 1000).toFixed(0)}k Ft`} subLabel={`${fuelEvents.length} alkalom`} />
        </div>
      </div>

      <div className="flex-1 border-t border-white/[0.08] bg-white/[0.02] p-4">
        <h4 className="mb-3 px-1 text-[9px] font-bold uppercase tracking-widest text-white/40">Tankolási napló</h4>
        <div className="space-y-2">
          {displayHistory.length > 0 ? displayHistory.map((item, idx) => {
            const isBetter = item.consumption < avgCons
            const diff = Math.abs(item.consumption - avgCons).toFixed(1)
            return (
              <div key={item.id || idx} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg flex flex-col items-center justify-center font-bold text-[9px] border ${lightBg} ${themeColor}`}>
                    <span>{new Date(item.event_date).getMonth() + 1}.</span>
                    <span className="text-xs -mt-0.5">{new Date(item.event_date).getDate()}</span>
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white text-xs">{item.title || 'Tankolás'}</p>
                    <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                      <span className="font-mono">{item.mileage.toLocaleString()} km</span>
                      <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-white/10" />
                      <span>{item.liters} {unit}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  {item.consumption > 0 ? (
                    <div className="flex flex-col items-end">
                      <span className="font-bold text-slate-900 dark:text-white text-xs font-mono">
                        {item.consumption.toFixed(1)} <span className="text-[9px] text-slate-400 font-sans font-normal">{unit}</span>
                      </span>
                      <div className={`text-[8px] font-bold flex items-center gap-0.5 ${isBetter ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {isBetter ? <TrendingDown className="w-2.5 h-2.5" /> : <TrendingUp className="w-2.5 h-2.5" />}
                        {diff}
                      </div>
                    </div>
                  ) : (
                    <span className="text-[9px] text-slate-400 italic">Bázis</span>
                  )}
                </div>
              </div>
            )
          }) : (
            <div className="text-center py-4 text-slate-400 dark:text-slate-500 text-xs italic">Nincs elegendő adat.</div>
          )}
        </div>
      </div>
    </Glass>
  )
}

function SummaryBox({ label, value, subLabel }: any) {
  return (
    <div className="bg-slate-900/5 dark:bg-white/5 p-2.5 rounded-xl border border-slate-200/50 dark:border-white/5">
      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">{label}</p>
      <p className="font-bold text-slate-900 dark:text-white text-xs mt-0.5 truncate">{value}</p>
      <p className="text-[8px] text-slate-400 dark:text-slate-500 truncate mt-0.5">{subLabel}</p>
    </div>
  )
}

