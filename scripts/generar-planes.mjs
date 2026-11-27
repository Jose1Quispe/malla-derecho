// Convierte los planes .md en data/planes.json
// Uso: node scripts/generar-planes.mjs
import fs from "node:fs";

const fuentes = [
  { id: "2017-4", nombre: "Plan 2017 reformulado (4 años)", archivo: "plan_de_estudios_2017_reformulado_4_a_os.md" },
  { id: "2017-5", nombre: "Plan 2017 original (5 años)", archivo: "plan_de_estudios_2017_original_5_a_os.md" },
];

const ANIOS = { PRIMER: 1, SEGUNDO: 2, TERCER: 3, CUARTO: 4, QUINTO: 5 };
const AREAS = { PENAL: "P", PRIVADA: "C", "PÚBLICA": "E", INTERNACIONAL: "I" };

// "CJR 101-106" -> ["CJR-101","CJR-106"]; "CJR 509-P" -> ["CJR-509-P"]
function parsearRequisitos(txt) {
  txt = txt.trim();
  if (txt === "-" || txt === "") return [];
  const nums = txt.replace(/^CJR[\s-]*/, "");
  const sufijo = nums.match(/^(\d+)-([A-Z])$/);
  if (sufijo) return [`CJR-${sufijo[1]}-${sufijo[2]}`];
  return nums.split("-").map((n) => `CJR-${n.trim()}`);
}

const leidos = fuentes.map(({ id, nombre, archivo }) => {
  const lineas = fs.readFileSync(archivo, "utf8").split(/\r?\n/);
  let anio = null, area = null;
  const materias = [];
  for (const l of lineas) {
    const h = l.match(/^#+\s+(?:QUINTO AÑO - ÁREA (\S+)|(PRIMER|SEGUNDO|TERCER|CUARTO) AÑO)/);
    if (h) {
      if (h[1]) { anio = 5; area = AREAS[h[1]]; } else { anio = ANIOS[h[2]]; area = null; }
      continue;
    }
    const m = l.match(/^\|\s*\*\*(CJR[\s-][^*]+)\*\*\s*\|(.*)\|\s*$/);
    if (!m || !anio) continue;
    const cols = m[2].split("|").map((c) => c.trim());
    const sigla = m[1].trim().replace(/^CJR\s/, "CJR-");
    const con4 = cols.length === 6; // plan 4 años tiene columna PERIODO
    const [nombreM, ...resto] = cols;
    const periodo = con4 ? resto.shift() : "A";
    const [h1, h2, cred, req] = resto;
    materias.push({
      sigla, nombre: nombreM, anio, area, periodo,
      horas: Number(h1), horasExtra: Number(h2), creditos: Number(cred),
      requisitos: parsearRequisitos(req),
    });
  }
  return { id, nombre, materias };
});

// Un solo Plan 2017: licenciatura (1º-4º) del archivo reformulado
// + especialidades (áreas de 5º año) del archivo original.
const [lic, orig] = leidos;
const planes = [{
  id: "2017",
  nombre: "Plan de Estudios 2017",
  areas: { P: "Penal", C: "Privada", E: "Pública", I: "Internacional" },
  materias: [...lic.materias, ...orig.materias.filter((m) => m.area)],
}];

// Validación: todo requisito debe existir en su plan
for (const p of planes) {
  const siglas = new Set(p.materias.map((m) => m.sigla));
  for (const m of p.materias)
    for (const r of m.requisitos)
      if (!siglas.has(r)) console.warn(`[${p.id}] ${m.sigla} requiere ${r} que no existe`);
  const porAnio = {};
  for (const m of p.materias) {
    const k = m.area ? `5-${m.area}` : m.anio;
    porAnio[k] = (porAnio[k] || 0) + m.creditos;
  }
  console.log(p.id, p.materias.length, "materias; créditos:", porAnio);
}

fs.mkdirSync("app/src/data", { recursive: true });
fs.writeFileSync("app/src/data/planes.json", JSON.stringify(planes, null, 2));
console.log("OK -> app/src/data/planes.json");
