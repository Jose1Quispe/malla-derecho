import { useMemo, useRef, useState } from 'react'
import { Background, Controls, Handle, Position, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ANCHO, ALTO, SEP_X, SEP_Y, abre, cumplidosDe, estadoDe, posiciones } from '../lib/malla'

// Un color por año, como en las mallas impresas
export const COLOR_ANIO = {
  1: { nombre: '1º año', fuerte: '#d97706', suave: '#fef3c7', fondo: 'rgba(251,191,36,0.10)' },
  2: { nombre: '2º año', fuerte: '#0284c7', suave: '#e0f2fe', fondo: 'rgba(56,189,248,0.10)' },
  3: { nombre: '3º año', fuerte: '#7c3aed', suave: '#ede9fe', fondo: 'rgba(167,139,250,0.10)' },
  4: { nombre: '4º año', fuerte: '#db2777', suave: '#fce7f3', fondo: 'rgba(244,114,182,0.10)' },
  5: { nombre: '5º año · Especialidad', fuerte: '#0d9488', suave: '#ccfbf1', fondo: 'rgba(45,212,191,0.10)' },
}
// Colores de estado (los mismos se usan en la leyenda y en el PDF)
export const ESTADOS = {
  aprobada:   { texto: 'Aprobada',   fuerte: '#059669', fondo: '#ecfdf5', letra: '#064e3b', etiqueta: '✓ APROBADA' },
  disponible: { texto: 'Abierta',    fuerte: '#2563eb', fondo: '#eff6ff', letra: '#0f172a', etiqueta: 'ABIERTA' },
  parcial:    { texto: 'Falta un requisito', fuerte: '#d97706', fondo: '#fffbeb', letra: '#78350f' },
  bloqueada:  { texto: 'Bloqueada',  fuerte: '#9ca3af', fondo: '#e5e7eb', letra: '#6b7280', etiqueta: '🔒' },
}
const VERDE = ESTADOS.aprobada.fuerte

function NodoMateria({ data }) {
  const { m, estado, foco, cumplidos } = data
  const e = ESTADOS[estado]
  const atenuado = foco && !foco.has(m.sigla)
  const etiqueta = estado === 'parcial' ? `${cumplidos}/${m.requisitos.length} REQ.` : e.etiqueta

  return (
    <div
      style={{
        width: ANCHO, height: ALTO, background: e.fondo, borderColor: e.fuerte, color: e.letra,
        borderStyle: estado === 'bloqueada' || estado === 'parcial' ? 'dashed' : 'solid',
        boxShadow: estado === 'disponible' ? '0 0 0 3px #bfdbfe, 0 6px 16px -6px #2563eb' : undefined,
      }}
      className={`relative flex overflow-hidden rounded-lg border-2 transition-[opacity,transform] duration-200 hover:-translate-y-0.5 ${atenuado ? 'opacity-20' : ''} ${estado === 'bloqueada' || estado === 'parcial' ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      title={m.requisitos.length ? `Requisitos: ${m.requisitos.join(', ')}` : 'Sin requisitos'}
    >
      <Handle type="target" position={Position.Left} className="!h-1 !w-1 !border-0 !bg-transparent" />
      {/* franja del color del año (identifica a qué año pertenece) */}
      <div style={{ background: COLOR_ANIO[m.anio].fuerte, opacity: estado === 'bloqueada' ? 0.35 : 1 }} className="w-1.5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col justify-between px-2.5 py-1.5">
        <div className="flex items-center gap-1.5 text-[11px]">
          <span style={{ background: e.fuerte }} className="rounded px-1.5 py-0.5 font-bold text-white">{m.sigla}</span>
          <span className="font-medium opacity-75">{m.creditos} cr · {m.periodo === 'S' ? 'Sem.' : 'Anual'}</span>
        </div>
        <p className="line-clamp-2 text-[12.5px] font-semibold leading-tight">{m.nombre}</p>
      </div>
      {etiqueta && (
        <span style={{ background: estado === 'bloqueada' ? 'transparent' : e.fuerte }}
          className="absolute right-0 top-0 rounded-bl-lg px-1.5 py-0.5 text-[9.5px] font-extrabold tracking-wide text-white">
          {etiqueta}
        </span>
      )}
      <Handle type="source" position={Position.Right} className="!h-1 !w-1 !border-0 !bg-transparent" />
    </div>
  )
}

function NodoTitulo({ data }) {
  const c = COLOR_ANIO[data.anio]
  return (
    <div style={{ width: ANCHO }} className="flex justify-center">
      <span style={{ background: c.fuerte }} className="rounded-full px-4 py-1 text-sm font-bold uppercase tracking-wide text-white shadow-md">
        {c.nombre}
      </span>
    </div>
  )
}

function NodoColumna({ data }) {
  const c = COLOR_ANIO[data.anio]
  return <div style={{ width: ANCHO + 28, height: data.alto, background: c.fondo, borderColor: c.suave }} className="rounded-2xl border-2" />
}

const nodeTypes = { materia: NodoMateria, titulo: NodoTitulo, columna: NodoColumna }

export default function Malla({ materias, aprobadas, onClickMateria }) {
  const [hover, setHover] = useState(null)
  const salida = useRef(null)
  // Pequeña espera al salir de una tarjeta: al pasar a la vecina no se apaga/enciende toda la malla
  const entrar = (id) => { clearTimeout(salida.current); setHover(id) }
  const salir = () => { clearTimeout(salida.current); salida.current = setTimeout(() => setHover(null), 150) }
  const pos = useMemo(() => posiciones(materias), [materias])

  // Al pasar el mouse: la materia, sus requisitos y las que abre
  const foco = useMemo(() => {
    if (!hover) return null
    const m = materias.find((x) => x.sigla === hover)
    return new Set([hover, ...m.requisitos, ...abre(hover, materias)])
  }, [hover, materias])

  const anios = [...new Set(materias.map((m) => m.anio))]
  const filas = (a) => materias.filter((m) => m.anio === a).length
  // width/height fijos: React Flow no tiene que volver a medir (ni ocultar) los nodos en cada cambio
  const nodes = useMemo(() => [
    ...anios.map((a) => ({
      id: `c${a}`, type: 'columna', width: ANCHO + 28, height: 54 + filas(a) * (ALTO + SEP_Y) + 14, zIndex: -1, selectable: false, draggable: false, focusable: false,
      position: { x: (a - 1) * (ANCHO + SEP_X) - 14, y: -14 },
      data: { anio: a, alto: 54 + filas(a) * (ALTO + SEP_Y) + 14 },
    })),
    ...anios.map((a) => ({
      id: `t${a}`, type: 'titulo', width: ANCHO, height: 30, selectable: false, draggable: false,
      position: { x: (a - 1) * (ANCHO + SEP_X), y: 0 }, data: { anio: a },
    })),
    ...materias.map((m) => ({
      id: m.sigla, type: 'materia', position: pos[m.sigla], draggable: false, width: ANCHO, height: ALTO,
      data: { m, estado: estadoDe(m, aprobadas), cumplidos: cumplidosDe(m, aprobadas), foco },
    })),
  ], [materias, aprobadas, foco, pos]) // eslint-disable-line react-hooks/exhaustive-deps
  const edges = useMemo(() => materias.flatMap((m) => m.requisitos.map((r) => {
    const activa = foco && (r === hover || m.sigla === hover)
    return {
      id: `${r}>${m.sigla}`, source: r, target: m.sigla, type: 'smoothstep',
      animated: !!activa,
      style: {
        // verde = requisito ya cumplido; gris = todavía no se abrió
        // verde: requisito cumplido y la materia ya se abrió; ámbar: cumplido pero aún falta otro requisito
        stroke: activa ? '#0f172a' : !aprobadas.has(r) ? '#9ca3af'
          : estadoDe(m, aprobadas) === 'parcial' ? ESTADOS.parcial.fuerte : VERDE,
        strokeWidth: activa ? 2.5 : aprobadas.has(r) ? 1.8 : 1.2,
        strokeDasharray: !activa && !aprobadas.has(r) ? '4 3' : undefined,
        opacity: foco && !activa ? 0.08 : aprobadas.has(r) ? 0.95 : 0.6,
      },
    }
  })), [materias, aprobadas, foco, hover])

  return (
    <div className="h-full w-full bg-white">
      <ReactFlow
        style={{ background: '#f8fafc' }}
        nodes={nodes} edges={edges} nodeTypes={nodeTypes}
        nodesConnectable={false} fitView fitViewOptions={{ padding: 0.04 }} minZoom={0.2}
        proOptions={{ hideAttribution: true }}
        onNodeClick={(_, n) => n.type === 'materia' && onClickMateria(n.data.m, n.data.estado)}
        onNodeMouseEnter={(_, n) => n.type === 'materia' && entrar(n.id)}
        onNodeMouseLeave={salir}
      >
        <Background gap={22} size={1.5} color="#cbd5e1" bgColor="#f8fafc" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
