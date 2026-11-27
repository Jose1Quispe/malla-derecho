import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthContext'
import { Aviso, Boton, Campo } from '../components/ui'

// Pantalla de inicio de sesión y registro
export default function Acceso() {
  const { session } = useAuth()
  const [modo, setModo] = useState('entrar') // 'entrar' | 'registro'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [cargando, setCargando] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function enviar(e) {
    e.preventDefault()
    setError(''); setInfo(''); setCargando(true)
    const { data, error } = modo === 'entrar'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password })
    setCargando(false)
    if (error) return setError(traducir(error.message))
    if (modo === 'registro' && !data.session)
      setInfo('Cuenta creada. Revisa tu correo y confirma tu cuenta para poder entrar.')
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-blue-950 via-blue-900 to-rose-900 p-4">
      <div className="w-full max-w-sm">
        <div className="text-center text-white">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-3xl shadow-lg">⚖️</span>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Derecho · UMSA</p>
          <h1 className="mt-1 text-3xl font-extrabold">Mi malla curricular</h1>
          <p className="mt-1 text-blue-100">Plan de Estudios 2017 · registra tu avance</p>
          <div className="mt-4 flex justify-center gap-1.5">
            {['bg-amber-400', 'bg-sky-400', 'bg-violet-400', 'bg-pink-400', 'bg-teal-400'].map((c) => (
              <span key={c} className={`h-1.5 w-8 rounded-full ${c}`} />
            ))}
          </div>
        </div>

        <form onSubmit={enviar} className="mt-6 space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
          <h2 className="text-lg font-semibold">{modo === 'entrar' ? 'Iniciar sesión' : 'Crear cuenta'}</h2>
          <Campo label="Correo" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Campo label="Contraseña" type="password" required minLength={6} value={password}
            onChange={(e) => setPassword(e.target.value)} />
          <Aviso>{error}</Aviso>
          <Aviso tipo="ok">{info}</Aviso>
          <Boton type="submit" disabled={cargando} className="w-full">
            {cargando ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : 'Registrarme'}
          </Boton>
        </form>

        <p className="mt-4 text-center text-sm text-blue-100">
          {modo === 'entrar' ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
          <button className="font-semibold text-amber-300 underline"
            onClick={() => { setModo(modo === 'entrar' ? 'registro' : 'entrar'); setError(''); setInfo('') }}>
            {modo === 'entrar' ? 'Regístrate' : 'Inicia sesión'}
          </button>
        </p>
      </div>
    </main>
  )
}

function traducir(msg) {
  if (msg.includes('Invalid login')) return 'Correo o contraseña incorrectos.'
  if (msg.includes('already registered')) return 'Ese correo ya tiene una cuenta.'
  if (msg.includes('Email not confirmed')) return 'Primero confirma tu correo.'
  if (msg.includes('at least 6')) return 'La contraseña debe tener al menos 6 caracteres.'
  return msg
}
