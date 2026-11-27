import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import Acceso from './pages/Acceso'
import Perfil from './pages/Perfil'
import Inicio from './pages/Inicio'

// Solo deja pasar a quien inició sesión; si no, lo manda a /acceso
function Protegida() {
  const { session, perfil, salir } = useAuth()
  if (session === undefined) return <p className="p-8 text-slate-500">Cargando…</p>
  if (!session) return <Navigate to="/acceso" replace />
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="flex h-14 items-center justify-between bg-gradient-to-r from-blue-950 via-blue-900 to-rose-900 px-5 text-white shadow-md">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 text-lg">⚖️</span>
          <span className="leading-tight">
            <span className="block text-[11px] font-semibold uppercase tracking-widest text-amber-300">Derecho · UMSA</span>
            <span className="block font-bold">Mi malla curricular</span>
          </span>
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link to="/perfil" className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 hover:bg-white/20">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-amber-400 text-xs font-bold uppercase text-blue-950">
              {(perfil?.nombres?.[0] ?? '?') + (perfil?.apellidos?.[0] ?? '')}
            </span>
            <span className="hidden sm:inline">{perfil?.nombres ? `${perfil.nombres} ${perfil.apellidos}` : 'Mi perfil'}</span>
          </Link>
          <button onClick={salir} className="rounded-full px-3 py-1 text-white/80 hover:bg-white/10 hover:text-white">Salir</button>
        </nav>
      </header>
      <Outlet />
    </div>
  )
}

function InicioRuta() {
  const { perfil } = useAuth()
  if (perfil === undefined) return <p className="p-6 text-slate-500">Cargando…</p>
  if (!perfil) return <Navigate to="/perfil" replace /> // primero completar datos
  return <Inicio />
}

function PerfilRuta() {
  const { perfil } = useAuth()
  if (perfil === undefined) return <p className="p-6 text-slate-500">Cargando…</p>
  return <Perfil key={perfil?.id ?? 'nuevo'} /> // se recarga cuando llega el perfil
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/acceso" element={<Acceso />} />
          <Route element={<Protegida />}>
            <Route path="/" element={<InicioRuta />} />
            <Route path="/perfil" element={<PerfilRuta />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
