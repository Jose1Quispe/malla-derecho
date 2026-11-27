import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Aviso, Boton, Campo } from '../components/ui'

// Datos del estudiante (los mismos que pide la hoja del plan de estudios)
export default function Perfil() {
  const { perfil, guardarPerfil, user } = useAuth()
  const navigate = useNavigate()
  const [f, setF] = useState({
    nombres: perfil?.nombres ?? '',
    apellidos: perfil?.apellidos ?? '',
    ci: perfil?.ci ?? '',
    reg_univ: perfil?.reg_univ ?? '',
    anio_ingreso: perfil?.anio_ingreso ?? '',
  })
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    setGuardando(true); setError('')
    try {
      await guardarPerfil({ ...f, anio_ingreso: f.anio_ingreso ? Number(f.anio_ingreso) : null })
      navigate('/')
    } catch (err) {
      setError('No se pudo guardar: ' + err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-bold text-slate-900">Datos del estudiante</h1>
      <p className="mt-1 text-slate-600">{user?.email}. Estos datos aparecerán en tu PDF de avance.</p>
      <form onSubmit={enviar} className="mt-6 grid gap-4 rounded-lg border border-slate-200 bg-white p-6 sm:grid-cols-2">
        <Campo label="Nombres" required value={f.nombres} onChange={cambiar('nombres')} />
        <Campo label="Apellidos" required value={f.apellidos} onChange={cambiar('apellidos')} />
        <Campo label="CI" value={f.ci} onChange={cambiar('ci')} />
        <Campo label="Registro universitario" value={f.reg_univ} onChange={cambiar('reg_univ')} />
        <Campo label="Año de ingreso" type="number" min="2017" max="2100" value={f.anio_ingreso}
          onChange={cambiar('anio_ingreso')} />
        <div className="sm:col-span-2 space-y-3">
          <Aviso>{error}</Aviso>
          <Boton type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Boton>
        </div>
      </form>
    </main>
  )
}
