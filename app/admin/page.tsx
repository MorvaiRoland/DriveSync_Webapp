import { createClient } from '@supabase/supabase-js'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { revalidatePath } from 'next/cache'

export const runtime = 'edge';
export const preferredRegion = 'lhr1'; // Kényszerítjük a Londoni régiót
// --- SUPABASE ADMIN CLIENT ---
const getAdminClient = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

// ==========================================
// SERVER ACTIONS (Adatbázis műveletek)
// ==========================================

// Promóciók
async function createPromotion(formData: FormData) {
    'use server'
    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const cta_text = formData.get('cta_text') as string
    const adminKey = formData.get('adminKey') as string

    if (adminKey !== process.env.ADMIN_ACCESS_KEY) return;
    if (!title) return;

    const supabase = getAdminClient()
    await supabase.from('promotions').insert({
        title,
        description,
        cta_text,
        is_active: false
    })

    revalidatePath(`/admin?key=${adminKey}`)
}

async function togglePromotion(formData: FormData) {
    'use server'
    const id = formData.get('id') as string
    const currentStatus = formData.get('currentStatus') === 'true'
    const adminKey = formData.get('adminKey') as string
    if (adminKey !== process.env.ADMIN_ACCESS_KEY) return;
    const supabase = getAdminClient()
    await supabase.from('promotions').update({ is_active: !currentStatus }).eq('id', id)
    revalidatePath(`/admin?key=${adminKey}`)
}

async function deletePromotion(formData: FormData) {
    'use server'
    const id = formData.get('id') as string
    const adminKey = formData.get('adminKey') as string
    if (adminKey !== process.env.ADMIN_ACCESS_KEY) return;
    const supabase = getAdminClient()
    await supabase.from('promotions').delete().eq('id', id)
    revalidatePath(`/admin?key=${adminKey}`)
}

// Release Notes
async function createReleaseNote(formData: FormData) {
    'use server'
    const version = formData.get('version') as string
    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const date = formData.get('date') as string
    const adminKey = formData.get('adminKey') as string
    if (adminKey !== process.env.ADMIN_ACCESS_KEY) return;
    const supabase = getAdminClient()
    await supabase.from('release_notes').insert({ version, title, description, release_date: date || new Date().toISOString() })
    revalidatePath(`/admin?key=${adminKey}`)
}

async function deleteReleaseNote(formData: FormData) {
    'use server'
    const id = formData.get('id') as string
    const adminKey = formData.get('adminKey') as string
    if (adminKey !== process.env.ADMIN_ACCESS_KEY) return;
    const supabase = getAdminClient()
    await supabase.from('release_notes').delete().eq('id', id)
    revalidatePath(`/admin?key=${adminKey}`)
}

// 6. Keresés
async function searchUsers(formData: FormData) {
    'use server'
    const query = formData.get('query') as string
    const adminKey = formData.get('adminKey') as string
    
    redirect(`/admin?key=${adminKey}&q=${encodeURIComponent(query)}`)
}


// ==========================================
// FŐ KOMPONENS
// ==========================================
export default async function AdminDashboard({
    searchParams,
}: {
    searchParams: Promise<{ key?: string, q?: string }>;
}) {
    // --- BIZTONSÁG ---
    const resolvedParams = await searchParams;
    const secretKey = resolvedParams?.key;
    const searchQuery = resolvedParams?.q || '';

    if (!secretKey || secretKey !== process.env.ADMIN_ACCESS_KEY) {
        return notFound();
    }

    const supabaseAdmin = getAdminClient();

    // --- ADATLEKÉRÉS ---
    const [carsRes, eventsRes, usersRes, promosRes, releaseRes] = await Promise.all([
        supabaseAdmin.from('cars').select('id'),
        supabaseAdmin.from('events').select('id, type, cost, car_id'),
        supabaseAdmin.auth.admin.listUsers(),
        supabaseAdmin.from('promotions').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('release_notes').select('*').order('release_date', { ascending: false })
    ]);

    const cars = carsRes.data || [];
    const events = eventsRes.data || [];
    const allUsers = usersRes.data.users || [];
    const promotions = promosRes.data || [];
    const releaseNotes = releaseRes.data || [];

    // --- STATISZTIKÁK SZÁMOLÁSA ---
    let userList = allUsers.map(u => ({
        id: u.id,
        email: u.email || '',
        created_at: u.created_at,
    })).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const totalRegisteredUsers = userList.length;

    // --- SZŰRÉS KERESÉS ALAPJÁN ---
    if (searchQuery) {
        userList = userList.filter(u => u.email.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    const totalCost = events.reduce((sum, e) => sum + (e.cost || 0), 0);

    return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-4 md:p-8">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 border-b border-slate-800 pb-6">
        <div>
            <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]"></div>
                <h1 className="text-3xl font-black text-white tracking-tight">ADMIN PARANCSNOKI HÍD</h1>
            </div>
            <p className="text-slate-400 text-sm mt-1">DynamicSense Technologies • <span className="text-amber-500 font-mono text-xs">MAGIC LINK ACCESS</span></p>
        </div>
        <Link href="/" className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors hover:text-white">
            Vissza az Appba
        </Link>
      </div>

            {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
         <KPICard title="Összes Tag" value={totalRegisteredUsers} subtitle="Regisztrált felhasználó" color="blue" icon={<span className="text-2xl">👥</span>} />
         <KPICard title="Autók száma" value={cars.length} subtitle="Rögzített jármű" color="amber" icon={<span className="text-2xl">🚗</span>} />
         <KPICard title="Adatok" value={events.length} subtitle="Esemény sor" color="purple" icon={<span className="text-2xl">📊</span>} />
         <KPICard title="Forgalom" value={`${(totalCost / 1000000).toFixed(1)}M`} subtitle="Költség (HUF)" color="emerald" icon={<span className="text-2xl">💰</span>} />
      </div>

      {/* SZEKCIÓ 1: PROMÓCIÓ KEZELŐ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        
        {/* BAL: ÚJ PROMÓ */}
        <div className="lg:col-span-1 bg-gradient-to-br from-slate-900 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2 relative z-10">
                <span className="bg-purple-500/20 text-purple-400 p-1.5 rounded-lg">🎁</span>
                Új Promóció
            </h3>
            <form action={createPromotion} className="space-y-4 relative z-10">
                <input type="hidden" name="adminKey" value={secretKey} />
                <input type="text" name="title" required placeholder="Főcím (pl. Akció)" className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-purple-500 outline-none" />
                <textarea name="description" rows={3} placeholder="Leírás..." className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-purple-500 outline-none" />
                <input type="text" name="cta_text" placeholder="Gomb szöveg" className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white outline-none" />
                <button type="submit" className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl transition-all">Hozzáadás +</button>
            </form>
        </div>

        {/* JOBB: PROMÓ LISTA */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
                <h3 className="font-bold text-white">Promóciók</h3>
                <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-400">{promotions.length} db</span>
            </div>
            <div className="overflow-y-auto max-h-[400px] flex-1">
                <table className="w-full text-left text-sm">
                    <tbody className="divide-y divide-slate-800">
                        {promotions.map((promo: any) => (
                            <tr key={promo.id} className="hover:bg-slate-800/40">
                                <td className="px-5 py-4">
                                    <div className="font-bold text-white">{promo.title}</div>
                                    <div className="text-slate-400 text-xs mt-1">{promo.description}</div>
                                </td>
                                <td className="px-5 py-4 text-center">
                                    {promo.is_active ? <span className="text-emerald-400 text-xs font-bold">LIVE ●</span> : <span className="text-slate-500 text-xs">INAKTÍV</span>}
                                </td>
                                <td className="px-5 py-4 text-right">
                                    <div className="flex justify-end gap-2">
                                        <form action={togglePromotion}>
                                            <input type="hidden" name="id" value={promo.id} />
                                            <input type="hidden" name="currentStatus" value={String(promo.is_active)} />
                                            <input type="hidden" name="adminKey" value={secretKey} />
                                            <button type="submit" className="text-xs font-bold underline text-slate-400 hover:text-white">{promo.is_active ? 'Leállítás' : 'Indítás'}</button>
                                        </form>
                                        <form action={deletePromotion}>
                                            <input type="hidden" name="id" value={promo.id} />
                                            <input type="hidden" name="adminKey" value={secretKey} />
                                            <button type="submit" className="text-xs font-bold text-red-500 hover:text-red-400 ml-2">Törlés</button>
                                        </form>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      </div>

      {/* SZEKCIÓ 2: FRISSÍTÉSI NAPLÓ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        
        {/* BAL: ÚJ FRISSÍTÉS */}
        <div className="lg:col-span-1 bg-gradient-to-br from-slate-900 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2 relative z-10">
                <span className="bg-blue-500/20 text-blue-400 p-1.5 rounded-lg">📅</span>
                Frissítési Napló
            </h3>
            <form action={createReleaseNote} className="space-y-4 relative z-10">
                <input type="hidden" name="adminKey" value={secretKey} />
                <div className="flex gap-4">
                    <input type="text" name="version" required placeholder="Verzió (v1.0)" className="w-1/3 bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none" />
                    <input type="date" name="date" required className="w-2/3 bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none" />
                </div>
                <input type="text" name="title" required placeholder="Frissítés címe" className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none" />
                <textarea name="description" rows={3} placeholder="Mit fejlesztettél?" className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none" />
                
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all">Közzététel 🚀</button>
            </form>
        </div>

        {/* JOBB: FRISSÍTÉS LISTA */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
                <h3 className="font-bold text-white">Eddigi Kiadások</h3>
                <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-400">{releaseNotes.length} db</span>
            </div>
            <div className="overflow-y-auto max-h-[400px] flex-1">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-950 text-slate-400 text-xs uppercase sticky top-0">
                        <tr>
                            <th className="px-5 py-3">Verzió</th>
                            <th className="px-5 py-3">Tartalom</th>
                            <th className="px-5 py-3 text-right">Művelet</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                        {releaseNotes.map((note: any) => (
                            <tr key={note.id} className="hover:bg-slate-800/40">
                                <td className="px-5 py-4 whitespace-nowrap">
                                    <div className="font-mono font-bold text-blue-400">{note.version}</div>
                                    <div className="text-slate-500 text-[10px]">{new Date(note.release_date).toLocaleDateString('hu-HU')}</div>
                                </td>
                                <td className="px-5 py-4">
                                    <div className="font-bold text-white">{note.title}</div>
                                    <div className="text-slate-400 text-xs mt-1 line-clamp-2">{note.description}</div>
                                </td>
                                <td className="px-5 py-4 text-right">
                                    <form action={deleteReleaseNote}>
                                        <input type="hidden" name="id" value={note.id} />
                                        <input type="hidden" name="adminKey" value={secretKey} />
                                        <button type="submit" className="text-slate-500 hover:text-red-400 p-2">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                        </button>
                                    </form>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      </div>

      {/* --- FELHASZNÁLÓK TÁBLÁZAT --- */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden mb-8">
          <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row justify-between items-center bg-slate-800/30 gap-4">
              <h3 className="font-bold text-white flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                  Felhasználók {searchQuery && <span className="text-slate-500 text-sm font-normal">(Szűrt)</span>}
              </h3>
              
              <form action={searchUsers} className="flex gap-2 w-full md:w-auto">
                  <input type="hidden" name="adminKey" value={secretKey} />
                  <input 
                    type="text" 
                    name="query" 
                    defaultValue={searchQuery}
                    placeholder="Keresés email alapján..." 
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:border-blue-500 outline-none w-full md:w-64"
                  />
                  <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-sm font-bold transition-colors">
                    Keresés
                  </button>
                  {searchQuery && (
                      <Link href={`/admin?key=${secretKey}`} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors">
                        X
                      </Link>
                  )}
              </form>
          </div>
          
          <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-slate-200 uppercase font-bold text-xs">
                      <tr>
                          <th className="px-6 py-4 w-12 text-center">#</th>
                          <th className="px-6 py-4">User</th>
                          <th className="px-6 py-4 text-right">Regisztráció</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                      {userList.length > 0 ? userList.map((u, index) => (
                          <tr key={u.id} className="hover:bg-slate-800/50 transition-colors">
                              <td className="px-6 py-4 text-center font-mono text-slate-600 text-xs">
                                  {index + 1}
                              </td>
                              <td className="px-6 py-4">
                                  <div className="font-bold text-white">{u.email}</div>
                                  <div className="text-[10px] font-mono text-slate-600">{u.id}</div>
                              </td>
                              <td className="px-6 py-4 text-right text-xs">
                                  {new Date(u.created_at).toLocaleDateString('hu-HU')}
                              </td>
                          </tr>
                      )) : (
                        <tr>
                            <td colSpan={3} className="px-6 py-8 text-center text-slate-500 italic">
                                Nincs találat erre a keresésre: "{searchQuery}"
                            </td>
                        </tr>
                      )}
                  </tbody>
              </table>
          </div>
      </div>
    </div>
  )
}

function KPICard({ title, value, subtitle, icon, color }: any) {
    const colorClasses = {
        blue: "bg-blue-500/10 border-blue-500/20 text-blue-400",
        amber: "bg-amber-500/10 border-amber-500/20 text-amber-400",
        emerald: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
        purple: "bg-purple-500/10 border-purple-500/20 text-purple-400",
    }
    return (
        <div className={`p-6 rounded-2xl border bg-slate-900 ${colorClasses[color as keyof typeof colorClasses] || "border-slate-800"}`}>
            <div className="flex justify-between items-start mb-4">
                <div>
                    <p className="text-xs uppercase font-bold text-slate-400 mb-1 tracking-wider">{title}</p>
                    <h2 className="text-3xl font-black text-white tracking-tight">{value}</h2>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 shadow-inner">{icon}</div>
            </div>
            <p className="text-xs text-slate-500 font-medium">{subtitle}</p>
        </div>
    )
}