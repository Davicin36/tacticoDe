import type { Estipulaciones, FaccionTC, ItemArmeria, ListaTrench, MejoraTC, MiembroTC, Moneda, PerfilPertrecho, PoderTC, UnidadTC, VarianteTC } from './tipos';
import { FACCIONES_TC, MERCENARIOS_TC, PERTRECHOS_TC } from './datos';
import { nuevoId } from '../logic/banda';

export const MAX_ELITE = 6;
export const CATEGORIAS = ['Armas a Distancia', 'Armas Cuerpo a Cuerpo', 'Granadas', 'Escudos', 'Armaduras', 'Equipo'];

export function nuevaListaTrench(nombre: string, faccion: string, variante: string | undefined, ducados: number): ListaTrench {
  const ini = FACCIONES_TC[faccion]?.variantes.find(v => v.id === variante)?.inicio;
  const usarIni = ini && ducados === 700;
  return {
    juego: 'trench', id: nuevoId(), nombre, faccion, ...(variante ? { variante } : {}),
    ducados: usarIni ? ini.ducados : ducados, gloria: usarIni ? ini.gloria : 0, miembros: [], actualizada: Date.now(),
  };
}

export const simbolo = (m: Moneda | null | undefined) => (m === 'g' ? '☼' : '♛');
export const precio = (c: number | null | undefined, m: Moneda | null | undefined) => `${c ?? 0} ${simbolo(m)}`;

/** Compara nombres sin tildes, mayúsculas ni plurales («Caballeros Infernales» = «Caballero Infernal»). */
const raiz = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .split(/\s+/).map(w => w.replace(/(es|s)$/, '')).join(' ');
const mismo = (a: string, b: string) => raiz(a) === raiz(b);

export interface Contexto {
  f: FaccionTC;
  v?: VarianteTC;
  unidades: UnidadTC[];
  mercenarios: UnidadTC[];
  armeria: ItemArmeria[];
  poderes: PoderTC[];
  mejoras: MejoraTC[];
  propios: Record<string, PerfilPertrecho>;
}

const cache = new Map<string, Contexto>();

/** Unidades, Armería y reglas de la facción con la variante aplicada. */
export function contexto(faccion: string, variante?: string): Contexto {
  const k = `${faccion}/${variante ?? ''}`;
  const c = cache.get(k);
  if (c) return c;
  const f = FACCIONES_TC[faccion];
  const v = f.variantes.find(x => x.id === variante);
  // Armería: la variante la sustituye entera o cambia/añade entradas
  let armeria = [...f.armeria];
  if (v) {
    if (v.armeriaCompleta) armeria = [...v.armeria];
    else for (const a of v.armeria) {
      const i = armeria.findIndex(x => x.nombre === a.nombre);
      if (i >= 0) armeria[i] = a; else armeria.push(a);
    }
    if (v.prohibidos) armeria = armeria.filter(a => !v.prohibidos!.some(p => mismo(p, a.nombre)));
    if (v.costes) armeria = armeria.map(a => { const x = Object.entries(v.costes!).find(([n]) => mismo(n, a.nombre)); return x ? { ...a, coste: x[1][0], moneda: x[1][1] } : a; });
  }
  // Unidades
  let unidades = f.unidades.filter(u => !v?.excluir?.some(n => mismo(n, u.nombre)));
  unidades = [...unidades, ...(v?.unidades ?? [])].map(u => {
    const lim = v?.limites && Object.entries(v.limites).find(([n]) => mismo(n, u.nombre));
    const cos = v?.costes && Object.entries(v.costes).find(([n]) => mismo(n, u.nombre));
    return { ...u, ...(lim ? { min: lim[1][0], max: lim[1][1] } : {}), ...(cos ? { coste: cos[1][0], moneda: cos[1][1] } : {}) };
  });
  for (const d of v?.derivadas ?? []) {
    const b = f.unidades.find(u => mismo(u.nombre, d.base));
    if (!b) continue;
    let claves = b.claves.split(', ').filter(x => !d.quitarClaves?.includes(x));
    if (d.claves) claves = [...claves, ...d.claves.split(', ').filter(x => !claves.includes(x))];
    unidades.push({
      ...b, nombre: d.nombre, en: d.en, min: d.min, max: d.max, coste: d.coste ?? b.coste, moneda: d.moneda ?? b.moneda,
      dist: d.dist ?? b.dist, cac: d.cac ?? b.cac, claves: claves.join(', '), base: b.nombre, nota: d.texto,
    });
  }
  // Mercenarios de la facción (mismo alineamiento)
  const sinM = v?.sinMercenarios;
  const mercenarios = sinM === 'todos' ? [] : MERCENARIOS_TC
    .filter(m => m.para?.includes('*') || m.para?.includes(f.clave) || (v?.mercenarios && m.nombre in v.mercenarios))
    .filter(m => !sinM?.includes(m.nombre))
    .map(m => { const l = v?.mercenarios?.[m.nombre]; return { ...m, mercenario: true, ...(l ? { min: l[0], max: l[1] } : {}) }; });
  const propios: Record<string, PerfilPertrecho> = {};
  for (const p of [...f.propios, ...(v?.propios ?? [])]) propios[p.nombre] = p;
  const ctx: Contexto = {
    f, v, unidades, mercenarios, armeria,
    poderes: [...f.poderes, ...(v?.poderes ?? [])],
    mejoras: [...(f.mejoras ?? []), ...(v?.mejoras ?? [])],
    propios,
  };
  cache.set(k, ctx);
  return ctx;
}

export const ctxDe = (l: ListaTrench) => contexto(l.faccion, l.variante);
export const unidadDe = (c: Contexto, m: MiembroTC) => (m.mercenario ? c.mercenarios : c.unidades).find(u => u.nombre === m.unidad);
export const claves = (u: UnidadTC) => u.claves.split(/,\s*/).filter(Boolean);
export const esElite = (u: UnidadTC) => claves(u).includes('ÉLITE');

/** Perfil de un Pertrecho: propio de la unidad, de la facción/variante o estándar del reglamento. */
export function perfilDe(c: Contexto, nombre: string, u?: UnidadTC): PerfilPertrecho | undefined {
  return u?.propios?.find(p => p.nombre === nombre) ?? c.propios[nombre] ?? PERTRECHOS_TC[nombre]
    ?? Object.values(PERTRECHOS_TC).find(p => mismo(p.nombre, nombre));
}

/** ¿Cumple la estipulación «Solo X»? */
export function cumpleSolo(e: Estipulaciones, u: UnidadTC) {
  if (!e.solo?.length) return true;
  const ks = claves(u);
  return e.solo.some(s => ks.includes(s) || mismo(s, u.nombre) || (u.base && mismo(s, u.base)) || raiz(u.nombre).startsWith(raiz(s)) || raiz(s).startsWith(raiz(u.nombre)));
}

/** Pertrechos propios de la unidad: los que siempre lleva y los que se compran aparte. */
export const propiosFijos = (u: UnidadTC) => (u.propios ?? []).filter(p => p.coste === undefined);
export const propiosOpcionales = (u: UnidadTC) => (u.propios ?? []).filter(p => p.coste !== undefined);

/** Mejoras que se le pueden comprar a la miniatura: las de su Entrada y las de la Banda que le encajan. */
export function mejorasPara(c: Contexto, u: UnidadTC) {
  return [...(u.mejoras ?? []), ...c.mejoras.filter(m => cumpleSolo(m, u))];
}

/** Poderes Goéticos que puede tener (ÉLITE de la Corte, o los propios de su Entrada). */
export function poderesPara(c: Contexto, u: UnidadTC) {
  if (!c.poderes.length || u.mercenario) return [];
  return c.poderes.filter(p => p.coste > 0 && numPoderes(u) > 0 && (p.solo?.length ? cumpleSolo(p, u) : esElite(u)));
}
/** Poderes sin coste que tiene siempre su Entrada (Solo Hechicero, Solo Cazador…). */
export const poderesFijos = (c: Contexto, u: UnidadTC) =>
  u.mercenario ? [] : c.poderes.filter(p => p.coste === 0 && p.solo?.length && !p.solo.includes('ÉLITE') && cumpleSolo(p, u));
export function numPoderes(u: UnidadTC) {
  const m = u.poderes.match(/hasta (\d+) Poder/);
  return m ? Number(m[1]) : 0;
}

/** Coste de una miniatura en ducados y Gloria. */
export function costeMiembro(c: Contexto, m: MiembroTC) {
  const u = unidadDe(c, m);
  const t = { d: 0, g: 0 };
  if (!u) return t;
  const suma = (n: number | null | undefined, mo: Moneda | null | undefined) => { t[mo === 'g' ? 'g' : 'd'] += n ?? 0; };
  suma(u.coste, u.moneda);
  for (const e of m.equipo) { const a = c.armeria.find(x => x.nombre === e); if (a) suma(a.coste, a.moneda); }
  for (const p of m.propios ?? []) { const x = u.propios?.find(y => y.nombre === p); if (x) suma(x.coste, x.moneda); }
  const mej = mejorasPara(c, u);
  for (const n of m.mejoras ?? []) { const x = mej.find(y => y.nombre === n); if (x) suma(x.coste, x.moneda); }
  for (const n of m.poderes ?? []) { const x = c.poderes.find(y => y.nombre === n); if (x) suma(x.coste, x.moneda); }
  return t;
}

export function costeTotal(l: ListaTrench) {
  const c = ctxDe(l);
  return l.miembros.reduce((s, m) => { const x = costeMiembro(c, m); return { d: s.d + x.d, g: s.g + x.g }; }, { d: 0, g: 0 });
}

const usosDe = (l: ListaTrench, nombre: string) => l.miembros.filter(m => m.unidad === nombre).length;

export function problemasMiembro(c: Contexto, m: MiembroTC): string[] {
  const u = unidadDe(c, m);
  if (!u) return ['Entrada de Banda desconocida.'];
  const p: string[] = [];
  if (u.sinArmeria && m.equipo.length) p.push('No puede tener Pertrechos de la Armería.');
  const items = m.equipo.map(e => c.armeria.find(a => a.nombre === e)).filter(Boolean) as ItemArmeria[];
  for (const a of items) if (!cumpleSolo(a, u)) p.push(`${a.nombre}: solo ${a.solo!.join(' y ')}.`);
  if (items.filter(a => a.tocado).length > 1) p.push('Solo puede llevar un Tocado.');
  if (items.some(a => a.nombre === 'Bayoneta') && !items.some(a => a.bayoneta)) p.push('La Bayoneta necesita un arma con Enganche de Bayoneta.');
  const n = numPoderes(u);
  const comprados = (m.poderes ?? []).filter(x => (c.poderes.find(y => y.nombre === x)?.coste ?? 0) > 0).length;
  if (comprados > n) p.push(`Solo puede tener ${n} Poderes Goéticos.`);
  return p;
}

export function problemasListaTC(l: ListaTrench): string[] {
  const c = ctxDe(l);
  const p: string[] = [];
  const t = costeTotal(l);
  if (t.d > l.ducados) p.push(`Te pasas ${t.d - l.ducados} ♛.`);
  if (t.g > l.gloria) p.push(`Te pasas ${t.g - l.gloria} ☼ (tienes ${l.gloria} de Gloria).`);
  for (const u of [...c.unidades, ...c.mercenarios]) {
    const n = l.miembros.filter(m => m.unidad === u.nombre && !!m.mercenario === !!u.mercenario).length;
    if (n < u.min) p.push(`${u.nombre}: ${u.min === 1 ? 'debe haber' : `mínimo ${u.min}`}${u.min === 1 ? ' 1' : ''} (tienes ${n}).`);
    if (u.max !== null && n > u.max) p.push(`${u.nombre}: máximo ${u.max} (tienes ${n}).`);
  }
  const elites = l.miembros.filter(m => { const u = unidadDe(c, m); return u && esElite(u); }).length;
  if (elites > MAX_ELITE) p.push(`Máximo ${MAX_ELITE} miniaturas de ÉLITE (tienes ${elites}).`);
  // Límites de Pertrechos, mejoras y poderes en toda la Banda
  const cuenta = new Map<string, number>();
  for (const m of l.miembros) for (const x of [...m.equipo, ...(m.mejoras ?? []), ...(m.poderes ?? [])]) cuenta.set(x, (cuenta.get(x) ?? 0) + 1);
  const conLimite: { nombre: string; limite?: number }[] = [...c.armeria, ...c.poderes, ...c.mejoras];
  for (const [nombre, n] of cuenta) {
    const x = conLimite.find(a => a.nombre === nombre && a.limite !== undefined);
    if (x && n > x.limite!) p.push(`${nombre}: Límite ${x.limite} en la Banda (tienes ${n}).`);
  }
  for (const m of l.miembros) for (const x of problemasMiembro(c, m)) p.push(`${m.unidad}: ${x}`);
  return [...new Set(p)];
}

export function nuevoMiembro(u: UnidadTC): MiembroTC {
  return { uid: nuevoId(), unidad: u.nombre, ...(u.mercenario ? { mercenario: true } : {}), equipo: [] };
}

export const usos = usosDe;

/** Lo que lleva una miniatura, en texto. */
export function equipoTexto(c: Contexto, m: MiembroTC) {
  const u = unidadDe(c, m);
  const fijos = u ? [...(u.fijos ?? []), ...propiosFijos(u).map(p => p.nombre)] : [];
  return [...fijos, ...m.equipo, ...(m.propios ?? []), ...(m.mejoras ?? []), ...(m.poderes ?? [])];
}

export function listaComoTexto(l: ListaTrench): string {
  const c = ctxDe(l), t = costeTotal(l);
  return [
    `${l.nombre} — ${c.f.nombre}${c.v ? ` · ${c.v.nombre}` : ''} (Trench Crusade)`,
    `${t.d}/${l.ducados} ♛${t.g || l.gloria ? ` · ${t.g}/${l.gloria} ☼` : ''} · ${l.miembros.length} miniaturas`,
    '',
    ...l.miembros.map(m => {
      const x = costeMiembro(c, m), eq = equipoTexto(c, m);
      return `- ${m.unidad}${m.mercenario ? ' (Mercenario)' : ''}${eq.length ? `: ${eq.join(', ')}` : ''} — ${x.d} ♛${x.g ? ` + ${x.g} ☼` : ''}`;
    }),
  ].join('\n');
}
