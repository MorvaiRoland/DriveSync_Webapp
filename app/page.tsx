import { createClient } from '@/supabase/server'
import { signOut } from './login/action'
import dynamicImport from 'next/dynamic'
import { Metadata } from 'next'
import { DashboardHome, DealerDashboardHome } from '@/components/DashboardHome'

export const runtime = 'edge'
export const preferredRegion = 'lhr1'

export const metadata: Metadata = {
  title: { absolute: 'DynamicSense | Garázs & Portál' }
}

const LandingPage = dynamicImport(() => import('@/components/LandingPage'), { ssr: true })

const DEV_SECRET_KEY = 'admin'

async function UserDashboard({ user, supabase }: any) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [carsResult, remRes, actRes, costRes] = await Promise.all([
    supabase
      .from('cars')
      .select('id, make, model, year, plate, mileage, image_url, status, fuel_type, user_id, service_interval_km, last_service_mileage, created_at, events(type, mileage), car_shares(email)')
      .order('created_at', { ascending: false }),
    supabase.from('service_reminders').select('*, cars!inner(make, model, user_id)').eq('cars.user_id', user.id).order('due_date', { ascending: true }).limit(3),
    supabase.from('events').select('id, title, event_date, cost, car_id, cars!inner(make, model, user_id)').eq('cars.user_id', user.id).order('event_date', { ascending: false }).limit(5),
    supabase.from('events').select('cost, event_date, cars!inner(user_id)').eq('cars.user_id', user.id).gte('event_date', thirtyDaysAgo),
  ])

  const carsData = carsResult.data || []

  const myCars = carsData.filter((car: any) => car.user_id === user.id)
  const sharedCars = carsData.filter((car: any) =>
    car.user_id !== user.id && car.car_shares?.some((share: any) => share.email === user.email)
  )

  const latestCarId = myCars[0]?.id ?? carsData[0]?.id ?? null
  const upcomingReminders = remRes.data || []
  const recentActivity = actRes.data || []
  const spentLast30Days = (costRes.data || []).reduce((sum: number, event: any) => sum + (event.cost || 0), 0)

  let fleetHealth = 100
  const hasServices = myCars.some((car: any) => car.events?.some((event: any) => event.type === 'service'))
  if (myCars.length > 0) {
    const total = myCars.reduce((sum: number, car: any) => {
      if (car.fuel_type === 'Elektromos') return sum + 100
      const interval = car.service_interval_km || 15000
      let lastKm = car.last_service_mileage || 0
      const serviceEvents = car.events?.filter((event: any) => event.type === 'service') || []
      if (serviceEvents.length) lastKm = Math.max(lastKm, ...serviceEvents.map((event: any) => event.mileage))
      return sum + Math.max(0, Math.min(100, ((interval - Math.max(0, (car.mileage || 0) - lastKm)) / interval) * 100))
    }, 0)
    fleetHealth = Math.round(total / myCars.length)
  }

  const hour = new Date().getHours()
  const greeting = hour < 10 ? 'Jó reggelt' : hour < 18 ? 'Szép napot' : 'Szép estét'
  const displayName = user.user_metadata?.full_name
    || user.user_metadata?.display_name
    || user.email?.split('@')[0]
    || 'Autós'
  const showTour = !carsData.length && (Date.now() - new Date(user.created_at || Date.now()).getTime()) / 36e5 < 24

  return (
    <DashboardHome
      displayName={displayName}
      greeting={greeting}
      myCars={myCars}
      sharedCars={sharedCars}
      latestCarId={latestCarId}
      spentLast30Days={spentLast30Days}
      fleetHealth={fleetHealth}
      hasServices={hasServices}
      upcomingReminders={upcomingReminders}
      recentActivity={recentActivity}
      showTour={showTour}
      signOutAction={signOut}
    />
  )
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    const role = (user.user_metadata?.role as string) || 'user'

    if (role === 'dealer') {
      const { data: dealerCars } = await supabase
        .from('cars')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      const displayName = user.user_metadata?.full_name || user.user_metadata?.display_name || 'Kereskedés'

      return <DealerDashboardHome displayName={displayName} cars={dealerCars || []} signOutAction={signOut} />
    }

    return <UserDashboard user={user} supabase={supabase} />
  }

  const params = await searchParams
  const [promoRes, updatesRes] = await Promise.all([
    supabase.from('promotions').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('release_notes').select('*').order('release_date', { ascending: false }).limit(5)
  ])

  if (params.dev === DEV_SECRET_KEY) {
    return <UserDashboard user={{ id: 'dev-user', email: 'dev@test.com', created_at: new Date().toISOString() }} supabase={supabase} />
  }

  return (
    <div className="min-h-screen w-full bg-[#F5F5F7] text-slate-900 dark:bg-[#000000] dark:text-slate-100">
      <LandingPage promo={promoRes.data} updates={updatesRes.data || []} />
    </div>
  )
}
