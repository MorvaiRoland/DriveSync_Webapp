import { createClient } from '@/supabase/server'
import { signOut } from '@/app/login/action'
import { redirect } from 'next/navigation'
import CostAnalyticsDashboard from '@/components/CostAnalyticsDashboard'
import HomeDashboardNav from '@/components/HomeDashboardNav'
import DashboardBackdrop from '@/components/DashboardBackdrop'
import { Wallet, TrendingUp, Car, AlertCircle, ArrowUpRight, CalendarRange } from 'lucide-react'
import Link from 'next/link'

export const metadata = {
  title: 'Pénzügyi Intelligencia | DynamicSense',
  description: 'Flotta szintű költségelemzés, trendek és előrejelzések.'
}

export const runtime = 'edge';

// Format currency helper
const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(amount)

// Glass container helper
function Glass({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`
      border border-white/10 bg-[#151515]/80
      backdrop-blur-2xl shadow-[0_14px_44px_rgba(0,0,0,0.42)]
      ${className}
    `}>
      {children}
    </div>
  )
}

export default async function CostAnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return redirect('/login')
  const displayName = user.user_metadata?.full_name
    || user.user_metadata?.display_name
    || user.email?.split('@')[0]
    || 'Autós'

  // Get data
  const [carsRes, eventsRes] = await Promise.all([
    supabase.from('cars').select('id, make, model, plate, mileage, status, fuel_type').eq('user_id', user.id).eq('status', 'active'),
    supabase.from('events').select('id, type, cost, event_date, mileage, car_id, title').eq('user_id', user.id).order('event_date', { ascending: false })
  ])

  const cars = carsRes.data || []
  const events = eventsRes.data || []

  if (cars.length === 0) return redirect('/')

  // Server stats calculation
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth()

  // 1. Annual spend (YTD)
  const thisYearEvents = events.filter(e => new Date(e.event_date).getFullYear() === currentYear)
  const ytdSpend = thisYearEvents.reduce((acc, e) => acc + Number(e.cost), 0)

  // 2. Last month spend
  const lastMonthEvents = events.filter(e => {
    const d = new Date(e.event_date)
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth - 1
  })
  const lastMonthSpend = lastMonthEvents.reduce((acc, e) => acc + Number(e.cost), 0)

  // 3. Most expensive car
  const spendByCar: Record<string, number> = {}
  thisYearEvents.forEach(e => {
    spendByCar[e.car_id] = (spendByCar[e.car_id] || 0) + Number(e.cost)
  })
  const mostExpensiveCarId = Object.keys(spendByCar).reduce((a, b) => spendByCar[a] > spendByCar[b] ? a : b, Object.keys(spendByCar)[0])
  const expensiveCar = cars.find(c => c.id.toString() === mostExpensiveCarId)

  return (
    <div className="dark relative min-h-screen overflow-x-clip bg-[#080808] font-sans text-white transition-colors duration-500">
      <DashboardBackdrop />
      <HomeDashboardNav displayName={displayName} signOutAction={signOut} />

      {/* Main Container */}
      <main className="relative z-10 mx-auto max-w-7xl space-y-5 px-3 pb-32 pt-5 sm:space-y-6 sm:px-6 sm:pt-7 md:pb-12">

        {/* ── HEADER ── */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/70">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.7)]" /> Pénzügyi áttekintés
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Költségelemzés<span className="text-amber-300">.</span>
            </h1>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#151515]/70 px-3 py-2 text-xs font-bold uppercase tracking-wider text-white/55 backdrop-blur-2xl">
            <CalendarRange className="h-4 w-4 text-amber-200" />
            Pénzügyi év: {currentYear}
          </div>
        </div>

        {/* ── METRICS GRID ── */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {/* 1. YTD SPEND */}
          <Glass className="rounded-2xl p-5 relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Wallet className="w-20 h-20 rotate-12 text-slate-500" />
            </div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-200">Idei összes költés</p>
            <h2 className="mb-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {formatCurrency(ytdSpend)}
            </h2>
            <p className="text-xs font-medium text-white/40">
              {lastMonthSpend > 0 ? (
                <>Előző hónap: <span className="font-semibold text-white/75">{formatCurrency(lastMonthSpend)}</span></>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" /> Költséghatékony időszak
                </span>
              )}
            </p>
          </Glass>

          {/* 2. MOST EXPENSIVE CAR */}
          <Glass className="rounded-2xl p-5 relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <AlertCircle className="w-20 h-20 -rotate-12 text-amber-500" />
            </div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-200">Legtöbb kiadás</p>
            <h2 className="mb-0.5 truncate text-xl font-bold tracking-tight text-white">
              {expensiveCar ? `${expensiveCar.make} ${expensiveCar.model}` : 'Nincs adat'}
            </h2>
            <p className="mb-3 font-mono text-xs tracking-widest text-white/40">{expensiveCar?.plate || '---'}</p>
            {expensiveCar && spendByCar[expensiveCar.id] > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/15 bg-amber-300/[0.08] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-200">
                <ArrowUpRight className="w-3 h-3" />
                {((spendByCar[expensiveCar.id] / ytdSpend) * 100).toFixed(0)}% az éves büdzséből
              </span>
            )}
          </Glass>

          {/* 3. FLEET SUMMARY */}
          <Glass className="rounded-2xl p-5 relative overflow-hidden group hover:-translate-y-1 transition-all duration-300 sm:col-span-2 lg:col-span-1">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Car className="w-20 h-20 text-slate-500" />
            </div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-white/45">Aktív Flotta</p>
            <div className="flex items-baseline gap-1.5 mb-3">
              <h2 className="text-3xl font-black tracking-tighter text-white">{cars.length}</h2>
              <span className="text-xs font-bold uppercase tracking-widest text-white/40">Aktív jármű</span>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-3">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/40">Tranzakciók</p>
                <p className="text-sm font-bold text-white/75">{events.length} db</p>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/40">Átlagos futás</p>
                <p className="font-mono text-sm font-bold text-white/75">
                  ~{Math.round(events.reduce((acc, e) => Math.max(acc, e.mileage || 0), 0) / (cars.length || 1)).toLocaleString()} km
                </p>
              </div>
            </div>
          </Glass>
        </div>

        {/* ── CLIENT DASHBOARD ── */}
        <div className="relative">
          <div className="mb-5 flex items-center gap-3 px-0.5">
            <h2 className="text-sm font-bold uppercase tracking-widest text-white">Részletes Jelentés</h2>
            <div className="h-px flex-1 bg-white/10" />
          </div>
          <CostAnalyticsDashboard events={events} cars={cars} />
        </div>

        {/* ── FOOTER ── */}
        <footer className="flex flex-col items-center gap-6 border-t border-white/10 pt-8 text-center">
          <div className="flex flex-wrap justify-center gap-6 sm:gap-10">
            {[
              { label: 'Feltételek', href: '/terms' },
              { label: 'Adatvédelem', href: '/privacy' },
              { label: 'Támogatás', href: '/support' }
            ].map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-[10px] font-bold uppercase tracking-widest text-white/40 transition-colors hover:text-amber-200"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <p className="font-mono text-[9px] uppercase tracking-wider text-white/25">
            DynamicSense • Biztonságos Elemzés • 2026 © Minden jog fenntartva.
          </p>
        </footer>
      </main>
    </div>
  )
}