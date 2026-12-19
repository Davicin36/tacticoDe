import type { EjercitoWM, EntradaWM, ListaWarmaster, ObjetoWM, TipoWM, UnidadWM, VarianteObjeto } from './tipos';
import { NOMBRE_TIPO } from './tipos';
import { EJERCITOS_WM, OBJETOS_WM, REGIMIENTOS } from './datos';
import { nuevoId } from '../logic/banda';

const TROPA: TipoWM[] = ['infanteria', 'caballeria', 'carro', 'monstruo', 'artilleria', 'maquina'];
const PERSONAJES: TipoWM[] = ['general', 'heroe', 'hechicero'];

export const esTropa = (u: UnidadWM) => TROPA.includes(u.tipo);
export const esPersonaje = (u: UnidadWM) => PERSONAJES.includes(u.tipo);
export const esMontura = (u: UnidadWM) => u.tipo.startsWith('montura');
export const esEspecial = (u: UnidadWM) => u.tipo === 'mejora-especial';

export function nuevaListaWarmaster(nombre: string, ejercito: string, puntos: number): ListaWarmaster {
  return { juego: 'warmaster', id: nuevoId(), nombre, ejercito, puntos, unidades: [], actualizada: Date.now() };
}

export const ejercitoDe = (l: ListaWarmaster): EjercitoWM => EJERCITOS_WM[l.ejercito];
const buscar = (ej: EjercitoWM, nombre: string | undefined) => nombre ? ej.unidades.find(u => u.nombre === nombre) : undefined;
export const unidadDe = (ej: EjercitoWM, e: EntradaWM) => buscar(e.ror ? REGIMIENTOS : ej, e.unidad);

/** Unidades que se pueden comprar como entrada propia (sin monturas, mejoras especiales, peanas añadidas ni invocadas). */
export const comprables = (ej: EjercitoWM) => ej.unidades.filter(u => (esTropa(u) || esPersonaje(u)) && !u.agregadoA && !u.invocada);

/** ¿La montura/mejora es para esta unidad? Vale el tipo (General, Héroe, Hechicero) o el nombre. */
function encaja(ej: EjercitoWM, para: string[] | undefined, u: UnidadWM) {
  if (!para) return false;
  if (para.includes(u.nombre)) return true;
  if (!esPersonaje(u) || ej.monturasExcluye?.includes(u.nombre)) return false;
  return para.includes(NOMBRE_TIPO[u.tipo]);
}
export const monturasPara = (ej: EjercitoWM, u: UnidadWM) => ej.unidades.filter(m => esMontura(m) && encaja(ej, m.para, u));
export const especialesPara = (ej: EjercitoWM, u: UnidadWM) => ej.unidades.filter(m => esEspecial(m) && encaja(ej, m.para, u));
export const agregadosPara = (ej: EjercitoWM, u: UnidadWM) =>
  ej.unidades.filter(a => a.agregadoA && (a.agregadoA.includes(u.nombre) || (u.tipo === 'infanteria' && a.agregadoA.includes('Infantería'))));
export const mejorasPara = (ej: EjercitoWM, u: UnidadWM) =>
  (ej.mejoras ?? []).filter(m => m.para === u.nombre || m.para === NOMBRE_TIPO[u.tipo]);

/** Valor numérico de los Ataques en combate («3/1» → 3, «+2» → 2). */
const num = (s: string) => { const m = s.match(/\d+/); return m ? Number(m[0]) : 0; };

/** Puede lanzar hechizos (Hechicero, Señor Hechicero, Señor Demoníaco con poderes…) */
export function esHechicero(e: EntradaWM, u: UnidadWM) {
  return u.tipo === 'hechicero' || e.especial === 'Señor Hechicero' || !!e.mejoras?.includes('Poderes de Hechicero');
}

/** Rango del objeto que le corresponde a la unidad (estandartes), o null si no puede llevarlo. */
export function varianteDe(o: ObjetoWM, u: UnidadWM): VarianteObjeto | null | undefined {
  if (!o.variantes) return undefined;
  const a = num(u.ataques), h = num(u.impactos);
  return o.variantes.find(v => {
    const c = v.cond;
    if (c.ataquesMin !== undefined && a < c.ataquesMin) return false;
    if (c.ataquesMax !== undefined && a > c.ataquesMax) return false;
    if (c.ataques && !c.ataques.includes(a)) return false;
    if (c.impactos && !c.impactos.includes(h)) return false;
    if (c.armadura && !c.armadura.includes(u.armadura)) return false;
    return true;
  }) ?? null;
}

export function costeObjeto(o: ObjetoWM, u: UnidadWM): number | null {
  if (!o.variantes) return o.coste ?? 0;
  return varianteDe(o, u)?.coste ?? null;
}

/** Objetos mágicos que puede llevar la entrada (sin contar los que ya se usan en el ejército). */
export function objetosPara(e: EntradaWM, u: UnidadWM): ObjetoWM[] {
  if (e.ror || u.sinObjetos) return [];
  const tropaConEstandarte = ['infanteria', 'caballeria', 'carro'].includes(u.tipo);
  return OBJETOS_WM.filter(o => {
    if (o.tipo === 'estandarte') return tropaConEstandarte && costeObjeto(o, u) !== null;
    if (o.tipo === 'arma') return tropaConEstandarte || esPersonaje(u);
    if (!esPersonaje(u)) return false;
    if (!o.solo) return true;
    return o.solo.some(s => (s === 'General' && u.tipo === 'general') || (s === 'Hechicero' && esHechicero(e, u)) || s === u.nombre);
  });
}

export function costeEntrada(ej: EjercitoWM, e: EntradaWM): number {
  const u = unidadDe(ej, e);
  if (!u) return 0;
  let c = u.coste ?? 0;
  c += buscar(ej, e.montura)?.coste ?? 0;
  c += buscar(ej, e.especial)?.coste ?? 0;
  c += buscar(ej, e.agregado)?.coste ?? 0;
  for (const m of e.mejoras ?? []) c += ej.mejoras?.find(x => x.nombre === m)?.coste ?? 0;
  const o = OBJETOS_WM.find(x => x.id === e.objeto);
  if (o) c += costeObjeto(o, u) ?? 0;
  return c;
}

export const costeTotal = (l: ListaWarmaster) => { const ej = ejercitoDe(l); return l.unidades.reduce((s, e) => s + costeEntrada(ej, e), 0); };

/** Cuántas veces aparece una unidad del ejército (como entrada, montura, mejora especial o peana añadida). */
export function usados(l: ListaWarmaster, nombre: string) {
  return l.unidades.filter(e => !e.ror && (e.unidad === nombre || e.montura === nombre || e.especial === nombre || e.agregado === nombre)).length;
}

export const miles = (puntos: number) => Math.floor(puntos / 1000);
/** Máximo permitido de una unidad con los puntos de la lista */
export function maximo(u: UnidadWM, puntos: number): number | null {
  if (u.tipo === 'general') return 1;
  const m = u.max === null ? null : u.max * Math.max(1, miles(puntos));
  if (u.maxEjercito !== undefined) return m === null ? u.maxEjercito : Math.min(m, u.maxEjercito);
  return m;
}
export function minimo(u: UnidadWM, puntos: number): number {
  if (u.tipo === 'general') return 1;
  return (u.min ?? 0) * miles(puntos);
}

/** Unidades que cuentan para la retirada y nº de bajas con las que el ejército se retira. */
export function retirada(l: ListaWarmaster) {
  const ej = ejercitoDe(l);
  const cuentan = l.unidades.filter(e => {
    const u = unidadDe(ej, e);
    if (!u || !esTropa(u) || u.invocada) return false;
    if (!e.ror && ej.rupturaExcluye?.includes(u.nombre)) return false;
    if (ej.rupturaSolo) return !e.ror && ej.rupturaSolo.includes(u.nombre);
    return true;
  }).length;
  return { unidades: cuentan, bajas: Math.ceil(cuentan / 2) + (ej.rupturaExtra ?? 0) };
}

/** Regimientos de Renombre que puede contratar este ejército (tabla de aliados). */
export function regimientosDisponibles(ejercito: string) {
  const fila = REGIMIENTOS.aliados?.[ejercito];
  return REGIMIENTOS.unidades.map((u, i) => ({ u, i })).filter(({ i }) => fila?.[i]);
}

export function problemasEntrada(l: ListaWarmaster, e: EntradaWM): string[] {
  const ej = ejercitoDe(l), u = unidadDe(ej, e);
  if (!u) return ['Unidad desconocida.'];
  const p: string[] = [];
  const o = OBJETOS_WM.find(x => x.id === e.objeto);
  if (o && !objetosPara(e, u).includes(o)) p.push(`No puede llevar ${o.nombre}.`);
  if (e.montura && !monturasPara(ej, u).some(m => m.nombre === e.montura)) p.push(`No puede llevar ${e.montura}.`);
  return p;
}

export function problemasListaWM(l: ListaWarmaster): string[] {
  const ej = ejercitoDe(l);
  const p: string[] = [];
  const total = costeTotal(l);
  if (total > l.puntos) p.push(`Te pasas ${total - l.puntos} puntos.`);
  const generales = l.unidades.filter(e => !e.ror && unidadDe(ej, e)?.tipo === 'general').length;
  if (generales !== 1) p.push(generales ? 'Solo puede haber un General.' : 'Falta el General.');
  for (const u of ej.unidades) {
    if (u.tipo === 'general' || u.invocada) continue;
    const n = usados(l, u.nombre), mx = maximo(u, l.puntos), mn = minimo(u, l.puntos);
    if (n < mn) p.push(`${u.nombre}: mínimo ${mn} (tienes ${n}).`);
    if (mx !== null && n > mx) p.push(`${u.nombre}: máximo ${mx} (tienes ${n}).`);
  }
  for (const c of ej.maxConjunto ?? []) {
    const n = c.unidades.reduce((s, x) => s + usados(l, x), 0), mx = c.max * Math.max(1, miles(l.puntos));
    if (n > mx) p.push(`${c.unidades.join(' + ')}: máximo ${mx} en total.`);
  }
  for (const m of ej.mejoras ?? []) {
    const n = l.unidades.filter(e => e.mejoras?.includes(m.nombre)).length;
    if (n > m.max) p.push(`${m.nombre}: máximo ${m.max}.`);
  }
  // Objetos mágicos: uno de cada en el ejército
  const objs = l.unidades.map(e => e.objeto).filter(Boolean) as string[];
  for (const id of new Set(objs)) if (objs.filter(x => x === id).length > 1) p.push(`${OBJETOS_WM.find(o => o.id === id)?.nombre}: solo uno en el ejército.`);
  // Regimientos de Renombre
  const ror = l.unidades.filter(e => e.ror);
  if (ror.length) {
    const mx = miles(l.puntos);
    if (ror.length > mx) p.push(`Regimientos de Renombre: máximo ${mx} (uno por cada 1000 puntos completos).`);
    const nombres = ror.map(e => e.unidad);
    const disp = regimientosDisponibles(l.ejercito).map(x => x.u.nombre);
    for (const nm of new Set(nombres)) {
      if (nombres.filter(x => x === nm).length > 1) p.push(`${nm}: es único.`);
      if (!disp.includes(nm)) p.push(`${nm}: no está disponible para ${ej.nombre}.`);
    }
    for (const [a, b] of REGIMIENTOS.incompatibles ?? []) if (nombres.includes(a) && nombres.includes(b)) p.push(`${a} no se puede contratar junto a ${b}.`);
    if (l.ejercito === 'dogs-of-war' && usados(l, 'Enanos') > 0)
      for (const nm of nombres) if (REGIMIENTOS.sinEnanosPerrosDeGuerra?.includes(nm)) p.push(`${nm} no se puede contratar con Enanos en Perros de Guerra.`);
  }
  for (const e of l.unidades) for (const x of problemasEntrada(l, e)) p.push(`${e.unidad}: ${x}`);
  return [...new Set(p)];
}

export function nuevaEntrada(u: UnidadWM, ror = false): EntradaWM {
  return { uid: nuevoId(), unidad: u.nombre, ...(ror ? { ror: true } : {}) };
}

/** Texto breve de lo que lleva una entrada (montura, mejoras, objeto). */
export function extrasTexto(e: EntradaWM): string[] {
  const o = OBJETOS_WM.find(x => x.id === e.objeto);
  return [e.agregado && `+ ${e.agregado}`, e.montura, e.especial, ...(e.mejoras ?? []), o?.nombre].filter(Boolean) as string[];
}

export function listaComoTexto(l: ListaWarmaster): string {
  const ej = ejercitoDe(l);
  const r = retirada(l);
  const linea = (e: EntradaWM) => {
    const x = extrasTexto(e);
    return `- ${e.unidad}${x.length ? ` (${x.join(', ')})` : ''}: ${costeEntrada(ej, e)} pts`;
  };
  const per = l.unidades.filter(e => { const u = unidadDe(ej, e); return u && esPersonaje(u) && !e.ror; });
  const tro = l.unidades.filter(e => { const u = unidadDe(ej, e); return u && esTropa(u) && !e.ror; });
  const ror = l.unidades.filter(e => e.ror);
  return [
    `${l.nombre} — ${ej.nombre} (Warmaster Revolution)`,
    `${costeTotal(l)}/${l.puntos} pts · ${r.unidades} unidades · se retira con ${r.bajas} bajas`,
    '', 'Personajes:', ...per.map(linea),
    '', 'Tropas:', ...tro.map(linea),
    ...(ror.length ? ['', 'Regimientos de Renombre:', ...ror.map(linea)] : []),
  ].join('\n');
}

/** Reglas especiales de una unidad del ejército (por número de nota). */
export function reglasDe(ej: EjercitoWM, u: UnidadWM, ror?: boolean) {
  const fuente = ror ? REGIMIENTOS : ej;
  return u.reglas.map(n => fuente.reglas[n]).filter(Boolean);
}
