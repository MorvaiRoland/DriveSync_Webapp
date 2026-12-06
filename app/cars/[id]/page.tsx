import { createClient } from '@/supabase/server'
import { notFound, redirect } from 'next/navigation'
import HomeDashboardNav from '@/components/HomeDashboardNav'
import DashboardBackdrop from '@/components/DashboardBackdrop'
import { signOut } from '@/app/login/action'
import CarDetailsClient from './CarDetailsClient'

type Car = {
  id: number
  make: string; model: string; plate: string; year: number; mileage: number
  image_url: string | null; mot_expiry: string | null; insurance_expiry: string | null
  service_interval_km: number; last_service_mileage: number; fuel_type: string
  color: string | null; vin: string | null
  transmission?: string | null; engine_size?: number | null; power_hp?: number | null
  user_id: string
  car_shares?: { email: string }[]
}

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata(props: Props) {
  const params = await props.params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { title: 'Autó Adatlap | DynamicSense', description: 'Saját autó adatlapja.' }

  const { data: car } = await supabase
    .from('cars')
    .select('make, model, user_id, car_shares(email)')
    .eq('id', params.id)
    .single()
  const canView = car?.user_id === user.id
    || car?.car_shares?.some((share: { email: string }) => share.email === user.email)

  return {
    title: car && canView ? `${car.make} ${car.model} | DynamicSense` : 'Autó Adatlap | DynamicSense',
    description: car && canView ? 'Részletes járműtörténet és adatok.' : 'Saját autó adatlapja.'
  }
}

export default async function CarDetailsPage(props: Props) {
  const params = await props.params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return redirect('/login')

  // 🛡️ SECURITY & PERMISSION CHECK
  const { data: carData, error } = await supabase
    .from('cars')
    .select('id, make, model, plate, year, mileage, image_url, mot_expiry, insurance_expiry, service_interval_km, last_service_mileage, fuel_type, color, vin, transmission, engine_size, power_hp, user_id, car_shares(email)')
    .eq('id', params.id)
    .single()

  if (error || !carData) return notFound()

  const car: Car = carData
  const isOwner = car.user_id === user.id
  const isShared = car.car_shares?.some((share: any) => share.email === user.email)
  const hasEditAccess = isOwner || isShared

  if (!hasEditAccess) return notFound()

  // DATA FETCHING
  const [eventsRes, remindersRes, tiresRes, docsRes, vignettesRes] = await Promise.all([
    supabase.from('events').select('id, type, title, description, event_date, mileage, cost, car_id, liters').eq('car_id', params.id).order('event_date', { ascending: false }),
    supabase.from('service_reminders').select('id, service_type, due_date, due_mileage, notify_email, notification_sent, note').eq('car_id', params.id).order('due_date', { ascending: true }),
    supabase.from('tires').select('id, brand, size, type, is_mounted, season, tread_depth, purchase_date').eq('car_id', params.id).order('is_mounted', { ascending: false }),
    supabase.from('car_documents').select('id, name, file_url, file_type, created_at, car_id').eq('car_id', params.id).order('created_at', { ascending: false }),
    supabase.from('vignettes').select('id, country, expiry_date, sticker_number').eq('car_id', params.id),
  ])

  const safeEvents = eventsRes.data || []
  const safeReminders = remindersRes.data || []
  const safeTires = tiresRes.data || []
  const safeDocs = docsRes.data || []
  const safeVignettes = vignettesRes.data || []

  const displayName = user.user_metadata?.full_name
    || user.user_metadata?.display_name
    || user.email?.split('@')[0]
    || 'Autós'

  return (
    <div className="dark relative min-h-screen overflow-x-clip bg-[#080808] font-sans text-white">
      <DashboardBackdrop />
      <HomeDashboardNav displayName={displayName} signOutAction={signOut} solid />

      <main className="relative z-10 mx-auto max-w-7xl px-3 pb-32 pt-5 sm:px-6 sm:pb-12 sm:pt-7">
        <CarDetailsClient
          car={car}
          events={safeEvents}
          reminders={safeReminders}
          tires={safeTires}
          docs={safeDocs}
          vignettes={safeVignettes}
          hasEditAccess={hasEditAccess}
        />
      </main>
    </div>
  )
}