import { createClient } from '@/supabase/server'
import { signOut } from '@/app/login/action'
import { redirect } from 'next/navigation'
import SettingsDashboard from '@/components/SettingsDashboard'
import HomeDashboardNav from '@/components/HomeDashboardNav'
import DashboardBackdrop from '@/components/DashboardBackdrop'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'

type PageProps = {
  searchParams: Promise<{ [key: string]: string | undefined }>
}

export const metadata = {
  title: 'Beállítások | DynamicSense',
  description: 'Fiók és adatkezelés'
}

export const runtime = 'edge';

export default async function SettingsPage({ searchParams }: PageProps) {
  const sParams = await searchParams
  const supabase = await createClient()

  // Auth protection
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return redirect('/login')

  const settings = user.user_metadata?.settings || { notify_email: true, notify_push: false, theme: 'system' }
  
  const message = sParams.success || sParams.error
  const isError = !!sParams.error
  const displayName = user.user_metadata?.full_name
    || user.user_metadata?.display_name
    || user.email?.split('@')[0]
    || 'Autós'

  return (
    <div className="dark relative min-h-screen overflow-x-clip bg-[#080808] font-sans text-white transition-colors duration-500">
      <DashboardBackdrop />
      <HomeDashboardNav displayName={displayName} signOutAction={signOut} />

      {/* Main Container */}
      <main className="relative z-10 mx-auto max-w-7xl space-y-5 px-3 pb-32 pt-5 sm:space-y-6 sm:px-6 sm:pt-7 md:pb-12">
        {/* Header section */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/70">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.7)]" />
              Fiók és megjelenés
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Beállítások<span className="text-amber-300">.</span>
            </h1>
          </div>

          {/* System Notifications */}
          {message && (
            <div className={`flex max-w-sm items-center gap-3 rounded-2xl border p-3 shadow-[0_14px_44px_rgba(0,0,0,0.35)] backdrop-blur-2xl animate-in fade-in slide-in-from-top-2 ${
              isError 
                ? 'border-red-400/20 bg-[#151515]/90 text-red-300'
                : 'border-emerald-400/20 bg-[#151515]/90 text-emerald-300'
            }`}>
              <div className="flex-shrink-0">
                {isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Rendszer</p>
                <p className="text-xs font-medium leading-tight truncate">{message}</p>
              </div>
            </div>
          )}
        </div>

        {/* Settings Dashboard Client Component */}
        <div className="relative">
          <SettingsDashboard 
            user={user} 
            settings={settings} 
          />
        </div>

        {/* Footer */}
        <footer className="flex flex-col items-center gap-6 border-t border-white/10 pb-8 pt-8 text-center">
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

          <div className="space-y-2">
            <p className="text-[9px] font-mono font-bold uppercase tracking-wider text-white/25">
              DynamicSense • Biztonságos Kapcsolat • 2026 © Minden jog fenntartva.
            </p>
          </div>
        </footer>
      </main>
    </div>
  )
}