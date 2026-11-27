# Plan de implementación – Malla curricular interactiva (Derecho UMSA, Plan 2017)

## Objetivo
Página web donde el estudiante:
1. Se registra / inicia sesión.
2. Marca las materias que ya aprobó (se guardan en la nube).
3. Ve la **malla en horizontal** (años como columnas, flechas de prerrequisitos) con colores:
   aprobada · disponible (cumple requisitos) · bloqueada.
4. Elige su **área de especialidad** (cuando llega a 4º año) y ve las materias de esa área.
5. Descarga su avance en **PDF**.

## El plan (uno solo: Plan 2017)
- **Licenciatura (1º a 4º año):** 38 materias, 60 créditos por año (datos del plan reformulado de 4 años).
- **Especialidad Superior (5º año):** 4 áreas a elegir: Penal (P), Privada (C), Pública (E) e Internacional (I), con 11 materias cada una.
- La elección del área se habilita en 4º año. Una vez elegida no se cambia (recomendación h del plan).
- Requisitos tipo "CJR 101-106" = CJR 101 **y** CJR 106 (no es rango).

## Stack
| Capa | Tecnología |
| --- | --- |
| Frontend | React + Vite + TailwindCSS |
| Diagrama | React Flow (`@xyflow/react`) + `dagre` (layout izquierda→derecha) |
| Backend API | Express.js (Serverless Function en Vercel, carpeta `/api`) |
| Base de datos + Auth | Supabase (Postgres + Supabase Auth + Row Level Security) |
| PDF | `html-to-image` + `jsPDF` (captura de la malla + tabla resumen) |
| Hosting | Vercel (frontend + `/api` en el mismo proyecto) |

## Modelo de datos (Supabase)
```sql
materias      (sigla PK, nombre, anio, periodo, creditos, horas, area)  -- area: null (licenciatura) o P/C/E/I
prerequisitos (materia, requiere)                                      -- un registro por requisito
perfiles      (id = auth.users.id, nombres, apellidos, ci, reg_univ, anio_ingreso, area_especialidad)
aprobadas     (user_id, materia, fecha)                                -- PK (user_id, materia), sin nota
```
- RLS: cada usuario solo lee/escribe su `perfil` y sus `aprobadas`; `materias` y `prerequisitos` son de lectura pública.
- Datos fuente: `app/src/data/planes.json`, generado con `node scripts/generar-planes.mjs`.

## Fases (paso a paso)
1. ✅ **Datos del plan**: los `.md` convertidos a `data/planes.json`.
2. ✅ **Proyecto base** (carpeta `app/`): Vite + React + Tailwind, carpeta `/api` con Express, `vercel.json`, `.env`.
3. ✅ **Supabase** (proyecto `malla-derecho`; SQL en `app/supabase/01-03`): tablas, RLS, carga de materias, Auth con email y contraseña.
4. ✅ **Auth y perfil** (la elección de área se hará en la fase 5, junto con la malla): registro, login, datos del estudiante y elección de área (habilitada en 4º año).
5. ✅ **Malla interactiva** (colores por año; panel en azul y guindo; área al aprobar 1º-3º): columnas por año (5º solo con el área elegida); clic para marcar aprobada; al pasar el mouse se resaltan las materias que desbloquea.
6. **API Express**: `GET /api/plan`, `GET/PUT /api/aprobadas`, `GET /api/progreso` (créditos, % de avance, materias disponibles).
7. ✅ **PDF** (`app/src/lib/pdf.js`; página 1 malla, página 2 detalle por año): datos del estudiante, malla coloreada (A3 horizontal), lista de aprobadas y pendientes con créditos.
8. ✅ **Despliegue** en Vercel: https://malla-derecho.vercel.app (repo: github.com/Jose1Quispe/malla-derecho, Root Directory `app`).
6. ⏸️ La API Express (fase 6) quedó mínima (`/api/plan`, `/api/salud`); la página habla directo con Supabase protegida por RLS.

## Pendiente de confirmar
- En el documento, las áreas de 5º año dicen **47 créditos**, pero sus materias suman **52**. Por ahora se usan los créditos de cada materia.
