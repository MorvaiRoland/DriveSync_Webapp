'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BarChart3,
  CarFront,
  Home,
  LogOut,
  Plus,
  Settings,
} from 'lucide-react'
import { CompactWeatherWidget } from '@/components/DashboardLazyComponents'

interface HomeDashboardNavProps {
  displayName: string
  signOutAction: () => Promise<void>
  isDealer?: boolean
  solid?: boolean
}

const links = [
  { href: '/', label: 'Áttekintés', icon: Home },
  { href: '/analytics', label: 'Elemzés', icon: BarChart3 },
]

export default function HomeDashboardNav({
  displayName,
  signOutAction,
  isDealer = false,
  solid = false,
}: HomeDashboardNavProps) {
  const pathname = usePathname()
  const initial = displayName.trim().charAt(0).toUpperCase() || 'D'

  return (
    <>
      <header className="sticky top-0 z-40 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <nav className={`mx-auto flex h-[4.25rem] max-w-7xl items-center gap-3 rounded-[1.5rem] border px-3 shadow-[0_12px_40px_rgba(0,0,0,0.38)] sm:px-5 ${
          solid ? 'border-white/[0.12] bg-[#111111]' : 'border-white/10 bg-[#111111]/80 backdrop-blur-2xl'
        }`}>
          <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="DynamicSense kezdőlap">
            <Image
              src="/DynamicSense-logo.png"
              alt=""
              width={34}
              height={34}
              priority
              className="shrink-0"
            />
            <span className="hidden truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:block">
              Dynamic<span className="text-amber-400">Sense</span>
            </span>
          </Link>

          <div className="hidden flex-1 items-center justify-center gap-1 md:flex">
            {links.map(({ href, label, icon: Icon }) => {
              const active = pathname === href

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-amber-300/10 text-amber-200'
                      : 'text-white/50 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              )
            })}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <CompactWeatherWidget compact />

            {isDealer && (
              <span className="hidden items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-300/[0.08] px-3 py-1.5 text-[10px] font-bold text-amber-200 sm:inline-flex">
                Kereskedő
              </span>
            )}

            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-200/20 bg-gradient-to-br from-amber-200/20 to-yellow-700/10 text-xs font-bold text-amber-100 shadow-inner">
              {initial}
            </span>

            <Link
              href="/settings"
              aria-label="Beállítások"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-white/50 transition hover:bg-amber-300/10 hover:text-amber-200 sm:flex"
            >
              <Settings className="h-4 w-4" />
            </Link>

            <form action={signOutAction} className="hidden sm:block">
              <button
                type="submit"
                aria-label="Kijelentkezés"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white/50 transition hover:bg-amber-300/10 hover:text-amber-200"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </nav>
      </header>

      <nav
        aria-label="Fő navigáció"
        className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 items-center rounded-[1.5rem] border border-white/10 bg-[#111111]/90 p-2 shadow-[0_12px_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
          <Link
            href="/"
            className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold ${
              pathname === '/' ? 'text-amber-300' : 'text-white/40'
            }`}
          >
            <CarFront className="h-5 w-5" />
            Garázs
          </Link>
          <Link
            href="/analytics"
            className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold ${
              pathname === '/analytics' ? 'text-amber-300' : 'text-white/40'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            Elemzés
          </Link>
          <Link
            href="/cars/new"
            aria-label="Új autó hozzáadása"
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 text-black shadow-[0_8px_20px_rgba(234,179,8,0.28)] transition-transform active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </Link>
          <Link
            href="/settings"
            className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold ${
              pathname === '/settings' ? 'text-amber-300' : 'text-white/40'
            }`}
          >
            <Settings className="h-5 w-5" />
            Beállítás
          </Link>
        </div>
      </nav>
    </>
  )
}
