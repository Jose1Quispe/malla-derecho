import { toJpeg } from 'html-to-image'
import { jsPDF } from 'jspdf'
import { getViewportForBounds } from '@xyflow/react'
import { ALTO, ANCHO, AREAS, PLAN, SEP_X, SEP_Y, estadoDe, resumen } from './malla'

const AZUL = [23, 37, 84]      // blue-950
const GUINDO = [136, 19, 55]   // rose-900
const DORADO = [251, 191, 36]  // amber-400
const VERDE = [5, 150, 105]
const GRIS = [148, 163, 184]
const AZUL_DISP = [37, 99, 235]
const AMBAR = [217, 119, 6]
const NOMBRE_ANIO = ['1º año', '2º año', '3º año', '4º año', '5º año · Especialidad']

// Toma una "foto" de toda la malla (no solo lo visible en pantalla)
async function fotoMalla(materias) {
  const anios = [...new Set(materias.map((m) => m.anio))]
  const maxFilas = Math.max(...anios.map((a) => materias.filter((m) => m.anio === a).length))
  const bounds = {
    x: -20, y: -20,
    width: anios.length * (ANCHO + SEP_X) - SEP_X + 40,
    height: 54 + maxFilas * (ALTO + SEP_Y) + 40,
  }
  const w = 2600, h = Math.round(w * (bounds.height / bounds.width))
  const vp = getViewportForBounds(bounds, w, h, 0.1, 4, 0)
  const el = document.querySelector('.react-flow__viewport')
  const opciones = {
    backgroundColor: '#ffffff', width: w, height: h, pixelRatio: 1.4, quality: 0.88,
    style: { width: `${w}px`, height: `${h}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` },
  }
  // html-to-image a veces devuelve la primera captura en blanco (fuentes/estilos aún sin cargar)
  await toJpeg(el, opciones)
  const src = await toJpeg(el, opciones)
  return { src, w, h }
}

export async function descargarPDF({ perfil, email, materias, aprobadas }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3' })
  const W = 420, H = 297, M = 12
  const { total, hechos, pct } = resumen(materias, aprobadas)
  const area = perfil.area_especialidad
  const fecha = new Date().toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' })

  // ---- Encabezado (azul con franja guindo, como la página)
  function encabezado(subtitulo) {
    doc.setFillColor(...AZUL); doc.rect(0, 0, W, 30, 'F')
    doc.setFillColor(...GUINDO); doc.rect(W * 0.6, 0, W * 0.4, 30, 'F')
    doc.setFillColor(...DORADO); doc.rect(0, 30, W, 1.2, 'F')
    doc.setTextColor(...DORADO); doc.setFont('helvetica', 'bold'); doc.setFontSize(9)
    doc.text('UNIVERSIDAD MAYOR DE SAN ANDRÉS · FACULTAD DE DERECHO Y CIENCIAS POLÍTICAS · CARRERA DE DERECHO', M, 10)
    doc.setTextColor(255, 255, 255); doc.setFontSize(18)
    doc.text(subtitulo, M, 20)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
    doc.text(`${PLAN.nombre}${area ? ` · Especialidad: ${AREAS[area]}` : ''}`, M, 26)
    doc.text(`Emitido el ${fecha}`, W - M, 26, { align: 'right' })
  }

  // ---- Página 1: datos + malla
  encabezado('Avance de malla curricular')
  doc.setTextColor(30, 41, 59); doc.setFontSize(10)
  const datos = [
    ['Estudiante', `${perfil.apellidos ?? ''}, ${perfil.nombres ?? ''}`],
    ['CI', perfil.ci || '—'], ['Reg. Univ.', perfil.reg_univ || '—'],
    ['Año de ingreso', perfil.anio_ingreso ? String(perfil.anio_ingreso) : '—'], ['Correo', email],
  ]
  let x = M
  for (const [k, v] of datos) {
    doc.setFont('helvetica', 'bold'); doc.text(`${k}:`, x, 39)
    const kw = doc.getTextWidth(`${k}: `)
    doc.setFont('helvetica', 'normal'); doc.text(v, x + kw, 39)
    x += kw + doc.getTextWidth(v) + 10
  }

  // barra de avance
  doc.setFont('helvetica', 'bold'); doc.text(`Avance: ${pct}%  (${hechos} de ${total} créditos · ${aprobadas.size} materias aprobadas)`, M, 46)
  doc.setFillColor(226, 232, 240); doc.roundedRect(W - M - 120, 42.5, 120, 4, 2, 2, 'F')
  if (pct) { doc.setFillColor(...GUINDO); doc.roundedRect(W - M - 120, 42.5, 120 * pct / 100, 4, 2, 2, 'F') }

  // leyenda
  const leyenda = [[VERDE, 'Aprobada'], [AZUL_DISP, 'Abierta (puedes tomarla)'], [AMBAR, 'Falta un requisito'], [GRIS, 'Bloqueada']]
  x = M
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9)
  for (const [c, t] of leyenda) {
    doc.setDrawColor(...c); doc.setLineWidth(0.6); doc.rect(x, 50, 4, 4)
    doc.text(t, x + 6, 53.3); x += doc.getTextWidth(t) + 14
  }

  // malla
  const { src, w, h } = await fotoMalla(materias)
  const maxW = W - 2 * M, maxH = H - 60 - M
  const esc = Math.min(maxW / w, maxH / h)
  doc.addImage(src, 'JPEG', (W - w * esc) / 2, 58, w * esc, h * esc)

  // ---- Página 2: detalle por año
  doc.addPage('a3', 'landscape')
  encabezado('Detalle de materias por año')
  const anios = [...new Set(materias.map((m) => m.anio))]
  const colW = (W - 2 * M - (anios.length - 1) * 6) / anios.length
  anios.forEach((a, i) => {
    const cx = M + i * (colW + 6)
    let y = 42
    const delAnio = materias.filter((m) => m.anio === a)
    const cred = delAnio.filter((m) => aprobadas.has(m.sigla)).reduce((s, m) => s + m.creditos, 0)
    const credT = delAnio.reduce((s, m) => s + m.creditos, 0)
    doc.setFillColor(...(i % 2 ? GUINDO : AZUL)); doc.roundedRect(cx, y - 6, colW, 9, 1.5, 1.5, 'F')
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
    doc.text(NOMBRE_ANIO[a - 1], cx + 3, y)
    doc.text(`${cred}/${credT} cr`, cx + colW - 3, y, { align: 'right' })
    y += 9
    for (const m of delAnio) {
      const est = estadoDe(m, aprobadas)
      const c = est === 'aprobada' ? VERDE : est === 'disponible' ? AZUL_DISP : est === 'parcial' ? AMBAR : GRIS
      doc.setFillColor(...c); doc.rect(cx, y - 3.2, 1.6, 11, 'F')
      doc.setTextColor(...(est === 'bloqueada' ? [100, 116, 139] : [15, 23, 42]))
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5)
      doc.text(m.sigla, cx + 3.5, y)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...c)
      doc.text(est === 'aprobada' ? 'APROBADA' : est === 'disponible' ? 'ABIERTA' : est === 'parcial' ? FALTA  : 'BLOQUEADA', cx + colW, y, { align: 'right' })
      doc.setTextColor(51, 65, 85); doc.setFontSize(8)
      const lineas = doc.splitTextToSize(m.nombre, colW - 6).slice(0, 2)
      doc.text(lineas, cx + 3.5, y + 3.8)
      y += 13.5
    }
  })

  // pie de página
  for (let p = 1; p <= doc.getNumberOfPages(); p++) {
    doc.setPage(p)
    doc.setFontSize(8); doc.setTextColor(...GRIS)
    doc.text('Documento informativo generado por el estudiante. No reemplaza el certificado oficial de Kardex.', M, H - 6)
    doc.text(`Página ${p} de ${doc.getNumberOfPages()}`, W - M, H - 6, { align: 'right' })
  }

  const nombre = `avance-malla-${(perfil.apellidos || 'estudiante').toLowerCase().replace(/\s+/g, '-')}.pdf`
  doc.save(nombre)
}
