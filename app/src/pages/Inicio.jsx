import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthContext'
import { AREAS, PLAN, abre, materiasVisibles, puedeElegirArea, resumen } from '../lib/malla'
import Malla from '../components/Malla'
import { descargarPDF } from '../lib/pdf'
import { Aviso, Boton } from '../components/ui'

export default function Inicio() {
  const { user, perfil, guardarPerfil } = useAuth()
  const [aprobadas, setAprobadas] = useState(null)
  const [error, setError] = useState('')
  const [areaElegida, setAreaElegida] = useState('')
  const [generando, setGenerando] = useState(false)

  useEffect(() => {
    supabase.from('aprobadas').select('materia').then(({ data, error }) => {
      if (error) setError('No se pudieron cargar tus materias: ' + error.message)
      setAprobadas(new Set((data ?? []).map((r) => r.materia)))
    })
  }, [])

  const area = perfil.area_especialidad
  const materias = useMemo(() => materiasVisibles(area), [area])

  if (!aprobadas) return <p className="p-6 text-slate-500">Cargando tu malla…</p>

  const { total, hechos, pct } = resumen(materias, aprobadas)
  const disponibles = materias.filter((m) => !aprobadas.has(m.sigla) && m.requisitos.every((r) => aprobadas.has(r))).length

  async function alternar(m, estado) {
    setError('')
    if (estado === 'bloqueada')
      return setError(`${m.sigla} está bloqueada. Primero aprueba: ${m.requisitos.filter((r) => !aprobadas.has(r)).join(', ')}.`)
    const nuevo = new Set(aprobadas)
    if (estado === 'aprobada') {
      const dependientes = abre(m.sigla, PLAN.materias).filter((s) => aprobadas.has(s))
      if (dependientes.length)
        return setError(`No puedes desmarcar ${m.sigla}: ya aprobaste ${dependientes.join(', ')}, que la requiere.`)
      nuevo.delete(m.sigla)
      setAprobadas(nuevo)
      const { error } = await supabase.from('aprobadas').delete().eq('user_id', user.id).eq('materia', m.sigla)
      if (error) { setAprobadas(aprobadas); setError('No se guardó: ' + error.message) }
    } else {
      nuevo.add(m.sigla)
      setAprobadas(nuevo)
      const { error } = await supabase.from('aprobadas').insert({ user_id: user.id, materia: m.sigla })
      if (error) { setAprobadas(aprobadas); setError('No se guardó: ' + error.message) }
    }
  }

  async function pdf() {
    setGenerando(true); setError('')
    try { await descargarPDF({ perfil, email: user.email, materias, aprobadas }) }
    catch (e) { setError('No se pudo generar el PDF: ' + e.message) }
    finally { setGenerando(false) }
  }

  async function confirmarArea() {
    if (!confirm(`¿Elegir el área ${AREAS[areaElegida]}? Después no se puede cambiar.`)) return
    try { await guardarPerfil({ area_especialidad: areaElegida }) }
    catch (e) { setError('No se guardó el área: ' + e.message) }
  }

  return (
    <div className="flex h-[calc(100vh-56px)] flex-col">
      <section className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-5 py-3">
        <div className="min-w-56 flex-1 rounded-xl bg-gradient-to-r from-blue-950 via-blue-900 to-rose-900 px-4 py-2.5 text-white shadow-sm sm:flex-none">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">Avance · {PLAN.nombre}{area ? ` · ${AREAS[area]}` : ''}</span>
            <span className="text-2xl font-extrabold">{pct}%</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-white/30">
            <div className="h-2 rounded-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-blue-100">{hechos} de {total} créditos</p>
        </div>
        <Dato color="from-blue-900 to-blue-950" valor={aprobadas.size} texto="aprobadas" />
        <Dato color="from-blue-700 to-blue-900" valor={disponibles} texto="disponibles" />
        <Dato color="from-rose-800 to-rose-950" valor={materias.length - aprobadas.size - disponibles} texto="bloqueadas" />
        <ul className="flex flex-wrap gap-3 text-xs font-medium text-slate-600">
          <li className="flex items-center gap-1.5"><span className="grid h-4 w-4 place-items-center rounded bg-emerald-600 text-[9px] text-white">✓</span>Aprobada</li>
          <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-blue-800 bg-white shadow" />Disponible</li>
          <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-slate-300 bg-slate-50" />Bloqueada</li>
        </ul>
        {!area && (
          puedeElegirArea(aprobadas) ? (
            <div className="flex items-center gap-2">
              <select value={areaElegida} onChange={(e) => setAreaElegida(e.target.value)}
                className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
                <option value="">Elige tu especialidad…</option>
                {Object.entries(AREAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <Boton disabled={!areaElegida} onClick={confirmarArea} className="py-1.5 text-sm">Confirmar</Boton>
            </div>
          ) : (
            <p className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs text-blue-900">🎓 Elegirás tu especialidad al aprobar todo 1º a 3º año.</p>
          )
        )}
        <button onClick={pdf} disabled={generando}
          className="ml-auto flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-950 to-rose-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-125 disabled:opacity-60">
          <span>📄</span>{generando ? 'Generando PDF…' : 'Descargar PDF'}
        </button>
        <p className="w-full text-xs text-slate-500">👆 Clic en una materia para marcarla como aprobada · Pasa el mouse para ver qué requiere y qué abre.</p>
      </section>
      {error && <div className="px-6 pt-3"><Aviso>{error}</Aviso></div>}
      <div className="flex-1">
        <Malla materias={materias} aprobadas={aprobadas} onClickMateria={alternar} />
      </div>
    </div>
  )
}

function Dato({ color, valor, texto }) {
  return (
    <div className={`rounded-xl bg-gradient-to-br ${color} px-4 py-2 text-white shadow-sm`}>
      <p className="text-2xl font-extrabold leading-none">{valor}</p>
      <p className="mt-0.5 text-xs font-medium text-white/90">{texto}</p>
    </div>
  )
}
