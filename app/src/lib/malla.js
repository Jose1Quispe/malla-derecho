import planes from '../data/planes.json'

export const PLAN = planes[0]
export const AREAS = PLAN.areas // { P: 'Penal', ... }

// Materias visibles: licenciatura + las del área elegida (si hay)
export function materiasVisibles(area) {
  return PLAN.materias.filter((m) => !m.area || m.area === area)
}

// estado: 'aprobada' | 'disponible' | 'bloqueada'
export function estadoDe(m, aprobadas) {
  if (aprobadas.has(m.sigla)) return 'aprobada'
  return m.requisitos.every((r) => aprobadas.has(r)) ? 'disponible' : 'bloqueada'
}

// Materias que dependen directamente de `sigla` (las que "abre")
export function abre(sigla, materias) {
  return materias.filter((m) => m.requisitos.includes(sigla)).map((m) => m.sigla)
}

// Puede elegir área cuando aprobó todo 1º a 3º año
export function puedeElegirArea(aprobadas) {
  return PLAN.materias.filter((m) => !m.area && m.anio <= 3).every((m) => aprobadas.has(m.sigla))
}

export function resumen(materias, aprobadas) {
  const total = materias.reduce((s, m) => s + m.creditos, 0)
  const hechos = materias.filter((m) => aprobadas.has(m.sigla)).reduce((s, m) => s + m.creditos, 0)
  return { total, hechos, pct: total ? Math.round((hechos / total) * 100) : 0 }
}

// Posiciones: una columna por año; dentro de la columna se ordena cerca de sus requisitos
export const ANCHO = 230, ALTO = 74, SEP_X = 90, SEP_Y = 18
export function posiciones(materias) {
  const y = {}, pos = {}
  for (const anio of [1, 2, 3, 4, 5]) {
    const col = materias.filter((m) => m.anio === anio)
      .map((m) => {
        const ys = m.requisitos.map((r) => y[r]).filter((v) => v !== undefined)
        return { m, peso: ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0 }
      })
      .sort((a, b) => a.peso - b.peso || a.m.sigla.localeCompare(b.m.sigla))
    col.forEach(({ m }, i) => {
      y[m.sigla] = i
      pos[m.sigla] = { x: (anio - 1) * (ANCHO + SEP_X), y: 40 + i * (ALTO + SEP_Y) }
    })
  }
  return pos
}
