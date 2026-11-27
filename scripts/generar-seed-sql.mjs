// Genera app/supabase/02_materias.sql desde app/src/data/planes.json
import fs from "node:fs";

const [plan] = JSON.parse(fs.readFileSync("app/src/data/planes.json", "utf8"));
const q = (v) => (v === null ? "null" : `'${String(v).replace(/'/g, "''")}'`);

const filas = plan.materias.map((m) =>
  `(${q(m.sigla)}, ${q(m.nombre)}, ${m.anio}, ${q(m.periodo)}, ${m.creditos}, ${m.horas}, ${q(m.area)})`);
const reqs = plan.materias.flatMap((m) => m.requisitos.map((r) => `(${q(m.sigla)}, ${q(r)})`));

const sql = `-- Generado por scripts/generar-seed-sql.mjs. Ejecutar después de 01_esquema.sql
insert into materias (sigla, nombre, anio, periodo, creditos, horas, area) values
${filas.join(",\n")}
on conflict (sigla) do update set nombre = excluded.nombre, anio = excluded.anio, periodo = excluded.periodo,
  creditos = excluded.creditos, horas = excluded.horas, area = excluded.area;

insert into prerequisitos (materia, requiere) values
${reqs.join(",\n")}
on conflict do nothing;
`;
fs.writeFileSync("app/supabase/02_materias.sql", sql);
console.log(`OK: ${filas.length} materias, ${reqs.length} requisitos`);
