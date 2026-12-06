import Image from 'next/image'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CarFront,
  Check,
  Clock3,
  Fuel,
  Gauge,
  Plus,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react'
import { MOBILE_CARD_SIZES } from '@/utils/imageOptimization'
import QuickMileageForm from '@/components/QuickMileageForm'
import HomeDashboardNav from '@/components/HomeDashboardNav'
import OnboardingTour from '@/components/OnboardingTour'
import {
  ChangelogModal,
  AiMechanic,
  FuelWidget,
} from '@/components/DashboardLazyComponents'

interface DashboardCar {
  id: string | number
  make: string
  model: string
  year?: number | null
  plate?: string | null
  mileage?: number | null
  image_url?: string | null
  status?: string | null
}

interface DashboardReminder {
  id: string | number
  car_id: string | number
  due_date: string
  service_type: string
  cars?: { make?: string; model?: string } | null
}

interface DashboardActivity {
  id: string | number
  title: string
  event_date: string
  cost?: number | null
}

interface DashboardHomeProps {
  displayName: string
  greeting: string
  myCars: DashboardCar[]
  sharedCars: DashboardCar[]
  latestCarId: string | null
  spentLast30Days: number
  fleetHealth: number
  hasServices: boolean
  upcomingReminders: DashboardReminder[]
  recentActivity: DashboardActivity[]
  showTour: boolean
  signOutAction: () => Promise<void>
}

function GlassPanel({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-[1.75rem] border border-white/10 bg-[#151515]/80 shadow-[0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-2xl ${className}`}
    >
      {children}
    </div>
  )
}

function DashboardBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -left-40 -top-32 h-[28rem] w-[28rem] rounded-full bg-amber-400/[0.08] blur-[100px]" />
      <div className="absolute -right-40 top-[18rem] h-[32rem] w-[32rem] rounded-full bg-yellow-600/[0.06] blur-[110px]" />
      <div className="absolute bottom-[-18rem] left-[28%] h-[30rem] w-[30rem] rounded-full bg-amber-200/[0.05] blur-[110px]" />
    </div>
  )
}

function Metric({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: React.ReactNode
  label: string
  value: string
  detail: string
  tone: 'gold'
}) {
  const toneStyles = tone === 'gold' ? 'bg-amber-300/10 text-amber-300' : ''

  return (
    <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-black/20 p-2.5 shadow-sm sm:p-3.5">
      <div className="mb-2 flex items-center justify-between gap-1.5 sm:mb-3 sm:gap-2">
        <span className="min-w-0 text-[9px] font-medium leading-3 text-white/50 sm:text-[11px] sm:leading-normal">{label}</span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8 sm:rounded-xl ${toneStyles}`}>{icon}</span>
      </div>
      <p className="truncate text-[13px] font-bold tracking-tight text-white sm:text-lg">{value}</p>
      <p className="mt-0.5 truncate text-[9px] text-white/35 sm:text-[10px]">{detail}</p>
    </div>
  )
}

function CarCard({
  car,
  shared = false,
  priority = false,
}: {
  car: DashboardCar
  shared?: boolean
  priority?: boolean
}) {
  const mileage = (car.mileage ?? 0).toLocaleString('hu-HU')

  return (
    <Link
      href={`/cars/${car.id}`}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-[1.6rem] border border-white/[0.09] bg-[#141414]/85 shadow-[0_12px_34px_rgba(0,0,0,0.45)] transition duration-300 hover:-translate-y-1 hover:border-amber-300/20 hover:shadow-[0_18px_42px_rgba(0,0,0,0.55)] active:scale-[0.99]"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-[#202020] via-[#111111] to-[#090909]">
        {car.image_url ? (
          <Image
            src={car.image_url}
            alt={`${car.make} ${car.model}`}
            fill
            sizes={MOBILE_CARD_SIZES}
            quality={82}
            priority={priority}
            loading={priority ? undefined : 'lazy'}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <CarFront className="h-16 w-16 text-amber-300/25" strokeWidth={1.2} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {shared && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-black/45 px-2.5 py-1 text-[10px] font-semibold text-amber-100 backdrop-blur-xl">
              <Users className="h-3 w-3" />
              Megosztva
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold backdrop-blur-xl ${
              car.status === 'active'
                ? 'border-emerald-200/35 bg-emerald-500/20 text-emerald-50'
                : 'border-amber-200/35 bg-amber-500/20 text-amber-50'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {car.status === 'active' ? 'Aktív' : 'Szerviz'}
          </span>
        </div>

        <div className="absolute inset-x-4 bottom-4">
          {car.plate && <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.16em] text-white/65">{car.plate}</p>}
          <h3 className="text-xl font-semibold tracking-tight text-white">
            {car.make} <span className="font-normal text-white/80">{car.model}</span>
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-white/[0.08]">
        <div className="px-4 py-3.5">
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-white/40">Kilométeróra</p>
          <p className="text-sm font-bold tabular-nums text-white/90">
            {mileage} <span className="text-xs font-medium text-white/40">km</span>
          </p>
        </div>
        <div className="flex items-center justify-between px-4 py-3.5">
          <div>
            <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-white/40">Évjárat</p>
            <p className="text-sm font-bold text-white/90">{car.year || '—'}</p>
          </div>
          <ArrowUpRight className="h-4 w-4 text-white/30 transition group-hover:text-amber-300" />
        </div>
      </div>
    </Link>
  )
}

function AddCarCard() {
  return (
    <Link
      href="/cars/new"
      id="tour-add-car"
      className="group flex min-h-[12rem] flex-col items-center justify-center rounded-[1.6rem] border border-dashed border-amber-300/20 bg-white/[0.02] p-6 text-center transition duration-300 hover:border-amber-300/50 hover:bg-amber-300/[0.04]"
    >
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-300 transition group-hover:scale-105">
        <Plus className="h-5 w-5" />
      </span>
      <span className="text-sm font-semibold text-white/90">Adj hozzá egy autót</span>
      <span className="mt-1 text-xs text-white/40">A garázsod új tagja</span>
    </Link>
  )
}

function SectionHeading({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-300/15 bg-amber-300/[0.07] text-amber-300 shadow-sm">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold tracking-tight text-white">{title}</h2>
          <p className="truncate text-xs text-white/45">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  )
}

function ActivityCard({
  reminders,
  activity,
}: {
  reminders: DashboardReminder[]
  activity: DashboardActivity[]
}) {
  return (
    <GlassPanel className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-300/10 text-amber-300">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-white">Teendők és aktivitás</h2>
            <p className="text-[11px] text-white/45">A garázsod legfrissebb hírei</p>
          </div>
        </div>
        {reminders.length > 0 && (
          <span className="rounded-full bg-amber-300/10 px-2.5 py-1 text-[10px] font-bold text-amber-200">
            {reminders.length} közelgő
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5">
        {reminders.length > 0 && (
          <div className="mb-5">
            <div className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold text-white/50">
              <Bell className="h-3.5 w-3.5 text-amber-300" />
              Közelgő emlékeztetők
            </div>
            <div className="space-y-2">
              {reminders.map((reminder) => {
                const dueDate = new Date(reminder.due_date)

                return (
                  <Link
                    key={reminder.id}
                    href={`/cars/${reminder.car_id}/reminders/new`}
                    className="flex items-center gap-3 rounded-2xl border border-amber-300/10 bg-amber-300/[0.04] p-3 transition hover:bg-amber-300/[0.08]"
                  >
                    <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-amber-300/10 text-amber-200 shadow-sm">
                      <span className="text-sm font-bold leading-none">{dueDate.getDate()}</span>
                      <span className="mt-0.5 text-[8px] font-semibold uppercase">{dueDate.toLocaleDateString('hu-HU', { month: 'short' })}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-white/90">{reminder.service_type}</span>
                      <span className="mt-0.5 block truncate text-[10px] text-white/45">
                        {reminder.cars?.make} {reminder.cars?.model}
                      </span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-amber-300/70" />
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {activity.length > 0 && (
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold text-white/50">
              <Clock3 className="h-3.5 w-3.5 text-amber-300" />
              Legutóbbi események
            </div>
            <div className="space-y-1">
              {activity.slice(0, 4).map((item) => (
                <div key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-300/[0.08] text-amber-200">
                    <Wrench className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white/90">{item.title}</p>
                    <p className="mt-0.5 text-[10px] text-white/35">
                      {new Date(item.event_date).toLocaleDateString('hu-HU', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  {(item.cost ?? 0) > 0 && (
                    <span className="shrink-0 text-[11px] font-semibold tabular-nums text-amber-200">
                      {item.cost!.toLocaleString('hu-HU')} Ft
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {reminders.length === 0 && activity.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 px-5 py-8 text-center">
            <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-300/[0.08] text-amber-200">
              <Check className="h-5 w-5" />
            </span>
            <p className="text-sm font-semibold text-white/90">Minden naprakész</p>
            <p className="mt-1 text-xs text-white/45">Az új események itt jelennek meg.</p>
          </div>
        )}
      </div>
    </GlassPanel>
  )
}

export function DashboardHome({
  displayName,
  greeting,
  myCars,
  sharedCars,
  latestCarId,
  spentLast30Days,
  fleetHealth,
  hasServices,
  upcomingReminders,
  recentActivity,
  showTour,
  signOutAction,
}: DashboardHomeProps) {
  return (
    <div className="dark relative min-h-screen overflow-x-clip bg-[#080808] font-sans text-white transition-colors duration-500">
      <DashboardBackdrop />
      {showTour && <OnboardingTour />}
      <AiMechanic />
      {myCars.length > 0 && <ChangelogModal />}
      <HomeDashboardNav displayName={displayName} signOutAction={signOutAction} />

      <main className="relative z-10 mx-auto max-w-7xl space-y-5 px-3 pb-32 pt-5 sm:space-y-6 sm:px-6 sm:pt-7 md:pb-12">
        <section id="tour-welcome">
          <GlassPanel className="relative flex min-h-[17rem] flex-col justify-between overflow-hidden p-5 sm:p-7 lg:p-8">
            <div aria-hidden="true" className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-amber-300/15 via-yellow-500/10 to-amber-400/[0.04] blur-2xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/15 bg-amber-300/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-200 shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                A te digitális garázsod
              </span>
              <p className="mt-5 text-sm font-medium text-white/50">{greeting},</p>
              <h1 className="mt-1 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {displayName}
                <span className="text-amber-300">.</span>
              </h1>
              <p className="mt-2 max-w-lg text-sm leading-6 text-white/50">
                Minden autód, fontos teendőd és kiadásod egy helyen — egyszerűen átláthatóan.
              </p>
            </div>

            <div id="tour-stats" className="relative mt-6 grid grid-cols-3 gap-2 sm:gap-2.5">
              <Metric
                icon={<CarFront className="h-4 w-4" />}
                label="Saját autók"
                value={`${myCars.length}`}
                detail="jármű a garázsban"
                tone="gold"
              />
              <Metric
                icon={<Gauge className="h-4 w-4" />}
                label="Flottaállapot"
                value={hasServices ? `${fleetHealth}%` : '—'}
                detail={hasServices ? 'szervizintervallum alapján' : 'rögzíts egy szervizt'}
                tone="gold"
              />
              <Metric
                icon={<Wallet className="h-4 w-4" />}
                label="Kiadás · 30 nap"
                value={`${spentLast30Days.toLocaleString('hu-HU')} Ft`}
                detail="rögzített események"
                tone="gold"
              />
            </div>
          </GlassPanel>

        </section>

        <section className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.75fr)]">
          {myCars.length > 0 ? (
            <div id="tour-mileage">
              <QuickMileageForm cars={myCars} latestCarId={latestCarId} />
            </div>
          ) : (
            <GlassPanel className="flex min-h-[10.5rem] items-center gap-4 p-5 sm:p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-200">
                <CarFront className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-white">Kezdd a saját garázsoddal</h2>
                <p className="mt-1 text-xs leading-5 text-white/50">Vedd fel az autódat, és rögzítsd könnyedén a kilométeróra állását.</p>
              </div>
              <Link href="/cars/new" aria-label="Első autó hozzáadása" className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 text-black shadow-lg shadow-amber-500/15 transition hover:brightness-110">
                <Plus className="h-5 w-5" />
              </Link>
            </GlassPanel>
          )}
          <div className="min-w-0">
            <FuelWidget />
          </div>
        </section>

        <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(19rem,0.85fr)]">
          <div className="min-w-0 space-y-7">
            <section id="tour-cars">
              <SectionHeading
                icon={<CarFront className="h-5 w-5" />}
                title="Saját garázs"
                subtitle="A járműveid és legfontosabb adataik"
                action={<span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/65">{myCars.length} jármű</span>}
              />
              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                {myCars.map((car, index) => (
                  <CarCard key={car.id} car={car} priority={index === 0} />
                ))}
                <AddCarCard />
              </div>
            </section>

            {sharedCars.length > 0 && (
              <section>
                <SectionHeading
                  icon={<Users className="h-5 w-5" />}
                  title="Megosztva veled"
                  subtitle="A másokkal közösen használt autók"
                />
                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  {sharedCars.map((car) => <CarCard key={car.id} car={car} shared />)}
                </div>
              </section>
            )}

          </div>

          <aside className="min-w-0 space-y-5">
            <ActivityCard reminders={upcomingReminders} activity={recentActivity} />
            <GlassPanel className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-200">
                  <TrendingUp className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-medium text-white/50">Az elmúlt 30 napban</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-amber-200">{spentLast30Days.toLocaleString('hu-HU')} Ft</p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-5 text-white/45">A kiadási összeg az autóidhoz rögzített események alapján frissül.</p>
              <Link href="/analytics" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 transition hover:text-amber-100">
                Részletes elemzés <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </GlassPanel>
          </aside>
        </section>

        <footer className="pb-2 pt-1 text-center text-[10px] text-white/25">
          DynamicSense · A garázsod, egy új nézőpontból
        </footer>
      </main>
    </div>
  )
}

export function DealerDashboardHome({
  displayName,
  cars,
  signOutAction,
}: {
  displayName: string
  cars: DashboardCar[]
  signOutAction: () => Promise<void>
}) {
  return (
    <div className="dark relative min-h-screen overflow-x-clip bg-[#080808] font-sans text-white transition-colors duration-500">
      <DashboardBackdrop />
      <HomeDashboardNav displayName={displayName} isDealer signOutAction={signOutAction} />
      <main className="relative z-10 mx-auto max-w-7xl space-y-7 px-3 pb-32 pt-6 sm:px-6 sm:pt-8 md:pb-12">
        <GlassPanel className="relative overflow-hidden p-6 sm:p-8">
          <div aria-hidden="true" className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-amber-300/15 via-yellow-500/10 to-amber-400/[0.04] blur-2xl" />
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/15 bg-amber-300/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-200 shadow-sm">
                <Sparkles className="h-3.5 w-3.5" /> Kereskedői portál
              </span>
              <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Üdvözlünk, {displayName}<span className="text-amber-300">.</span>
              </h1>
              <p className="mt-2 text-sm text-white/50">Kezeld és tekintsd át a készletedet egy helyen.</p>
            </div>
            <Link href="/cars/new" className="relative inline-flex items-center justify-center gap-2 self-start rounded-full bg-gradient-to-r from-amber-300 to-yellow-600 px-5 py-3 text-sm font-semibold text-black shadow-lg shadow-amber-500/15 transition hover:brightness-110 sm:self-auto">
              <Plus className="h-4 w-4" /> Új autó felvétele
            </Link>
          </div>
          <div className="relative mt-7 grid grid-cols-3 gap-2.5 sm:gap-3">
            <Metric icon={<CarFront className="h-4 w-4" />} label="Készlet" value={`${cars.length}`} detail="jármű a portálon" tone="gold" />
            <Metric icon={<Wallet className="h-4 w-4" />} label="Készletérték" value="—" detail="értékesítési adatok" tone="gold" />
            <Metric icon={<Activity className="h-4 w-4" />} label="Megtekintések" value="—" detail="statisztika hamarosan" tone="gold" />
          </div>
        </GlassPanel>

        <section>
          <SectionHeading
            icon={<CarFront className="h-5 w-5" />}
            title="Készlet"
            subtitle={`${cars.length} jármű`}
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((car, index) => <CarCard key={car.id} car={car} priority={index === 0} />)}
            {cars.length === 0 && (
              <GlassPanel className="col-span-full flex min-h-56 flex-col items-center justify-center p-8 text-center">
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-200">
                  <Fuel className="h-5 w-5" />
                </span>
                <p className="text-sm font-semibold text-white/90">Még nincs jármű a készletben</p>
                <p className="mt-1 text-xs text-white/45">Az első autót a jobb felső gombbal veheted fel.</p>
              </GlassPanel>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
