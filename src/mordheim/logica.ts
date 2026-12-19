// Mordheim: coste en coronas de oro, valor de banda, comprobaciones y campaña.
import type { Atributo, BandaMordheimDatos, GuerreroM, ItemLista, ListaMordheim, ObjetoMisc, TipoGuerrero } from './tipos';
import { ATRIBUTOS } from './tipos';
import { BANDAS_MORDHEIM, CATALOGO_M, ESPADAS_M, LESIONES_M, MAXIMOS_M, MISC_M, UMBRALES_M } from './datos';
import { nuevoId } from '../logic/banda';

export const bandaDe = (l: ListaMordheim): BandaMordheimDatos => BANDAS_MORDHEIM[l.banda];

/** Prefijo del tipo de las Espadas de Alquiler en la banda guardada. */
export const ESPADA = 'espada:';
export type Clase = 'heroe' | 'secuaz' | 'espada';

/** Datos del tipo de guerrero. `heroe` = Héroe de la banda (o Secuaz ascendido): compra equipo diverso y elige habilidades. */
export function datosDe(b: BandaMordheimDatos, g: Pick<GuerreroM, 'tipo' | 'promovido'>): { t: TipoGuerrero; heroe: boolean; clase: Clase } | undefined {
  if (g.tipo.startsWith(ESPADA)) {
    const t = ESPADAS_M.find(x => x.id === g.tipo.slice(ESPADA.length));
    return t && { t, heroe: false, clase: 'espada' };
  }
  const h = b.heroes.find(x => x.id === g.tipo);
  if (h) return { t: h, heroe: true, clase: 'heroe' };
  const s = b.secuaces.find(x => x.id === g.tipo);
  if (!s) return undefined;
  return g.promovido ? { t: s, heroe: true, clase: 'heroe' } : { t: s, heroe: false, clase: 'secuaz' };
}
/** El tipo tal cual, sin tener en cuenta ascensos. */
export const tipoDe = (b: BandaMordheimDatos, id: string) => datosDe(b, { tipo: id });

export const vivos = (l: ListaMordheim) => l.guerreros.filter(g => !g.muerto);
export const esEspada = (g: GuerreroM) => g.tipo.startsWith(ESPADA);

export function nuevaListaMordheim(nombre: string, banda: string, oro: number): ListaMordheim {
  return { juego: 'mordheim', id: nuevoId(), nombre, banda, oro, guerreros: [], actualizada: Date.now() };
}

export function nuevoGuerrero(t: TipoGuerrero, espada = false): GuerreroM {
  return { uid: nuevoId(), tipo: espada ? ESPADA + t.id : t.id, nombre: '', cantidad: 1, equipo: {}, mutaciones: [], ...(t.opciones ? { eleccion: t.opciones[0].nombre } : {}) };
}

/** Coronas disponibles: Marienburgo tiene 600 en campaña (500) o un 20 % más en batallas sueltas. */
export function oroDisponible(l: ListaMordheim): number {
  const b = bandaDe(l);
  if (!b?.bonusOro) return l.oro;
  return l.oro === 500 ? 600 : Math.round(l.oro * 1.2);
}

/** Espadas de Alquiler que puede contratar esta banda. */
export const espadasDisponibles = (b: BandaMordheimDatos) =>
  ESPADAS_M.filter(e => (!e.patrones || e.patrones.includes(b.id)) && !(e.excluye ?? []).includes(b.id));

/** Artículos de la lista de equipo que puede comprar este guerrero. */
export function equipoDisponible(b: BandaMordheimDatos, t: TipoGuerrero, heroe: boolean): ItemLista[] {
  if (!t.lista) return [];
  return (b.listas[t.lista]?.items ?? []).filter(i => {
    if (i.soloHeroes && !heroe) return false;
    if (t.sinArmadura && CATALOGO_M[i.nombre]?.tipo === 'armadura') return false;
    return true;
  });
}

/** Equipo diverso (solo Héroes) que no está ya en su lista de equipo. */
export function miscDisponible(b: BandaMordheimDatos, t: TipoGuerrero, heroe: boolean): ObjetoMisc[] {
  if (!heroe) return [];
  const enLista = new Set(t.lista ? b.listas[t.lista]?.items.map(i => i.nombre) : []);
  return MISC_M.filter(m => !enLista.has(m.nombre) && !(m.excluye ?? []).includes(b.id) && (!m.solo || m.solo.includes(b.id)) && (!m.humanos || t.raza === 'humano'));
}

function precio(b: BandaMordheimDatos, t: TipoGuerrero, nombre: string): number {
  const deLista = t.lista ? b.listas[t.lista]?.items.find(i => i.nombre === nombre)?.coste : undefined;
  return deLista ?? MISC_M.find(m => m.nombre === nombre)?.coste ?? 0;
}

/** Mutaciones: la más cara a precio normal y las demás al doble (lo que haría cualquier jugador). */
export function costeMutaciones(b: BandaMordheimDatos, g: GuerreroM): number {
  const cs = g.mutaciones.map(n => b.mutaciones?.find(m => m.nombre === n)?.coste ?? 0).sort((x, y) => y - x);
  return cs.reduce((s, c, i) => s + (i === 0 ? c : c * 2), 0);
}

/** Coste de una miniatura con su equipo (sin multiplicar por el grupo). */
export function costeUnidad(b: BandaMordheimDatos, g: GuerreroM): number {
  const d = datosDe(b, g);
  if (!d) return 0;
  if (d.clase === 'espada') return d.t.coste;
  let c = d.t.coste + costeMutaciones(b, g);
  for (const [n, q] of Object.entries(g.equipo)) c += precio(b, d.t, n) * q;
  return c;
}

export const costeGuerrero = (b: BandaMordheimDatos, g: GuerreroM) => costeUnidad(b, g) * g.cantidad;
/** Coste de la banda viva (lo que se gasta al reclutarla). */
export const costeTotal = (l: ListaMordheim) => {
  const b = bandaDe(l);
  return b ? vivos(l).reduce((s, g) => s + costeGuerrero(b, g), 0) : 0;
};
/** Coste de todo lo comprado, vivo o muerto (para cobrar del tesoro en campaña). */
export const costeComprado = (l: ListaMordheim) => {
  const b = bandaDe(l);
  return b ? l.guerreros.reduce((s, g) => s + costeGuerrero(b, g), 0) : 0;
};

/** Guerreros que cuentan para el máximo (las Espadas de Alquiler no). */
export const numGuerreros = (l: ListaMordheim) => vivos(l).filter(g => !esEspada(g)).reduce((s, g) => s + g.cantidad, 0);

/** Máximo de guerreros: el de la banda, +1 por el Halfling y +1 por el Libro de Cocina Halfling. */
export function maxGuerreros(l: ListaMordheim): number {
  const b = bandaDe(l);
  const extra = vivos(l).reduce((s, g) => {
    const d = datosDe(b, g);
    return s + (d?.t.maxGuerreros ?? 0) + Object.keys(g.equipo).reduce((x, n) => x + (MISC_M.find(m => m.nombre === n)?.maxGuerreros ?? 0), 0);
  }, 0);
  return b.maxGuerreros + extra;
}

/** Valor de banda: 5 por guerrero (20 las criaturas grandes) más la experiencia; las Espadas de Alquiler, su valor fijo. */
export function valorBanda(l: ListaMordheim): number {
  const b = bandaDe(l);
  if (!b) return 0;
  return vivos(l).reduce((s, g) => {
    const d = datosDe(b, g);
    if (!d) return s;
    if (d.clase === 'espada') return s + (d.t.valor ?? 0) + expDe(b, g);
    return s + g.cantidad * ((d.t.grande ? 20 : 5) + expDe(b, g));
  }, 0);
}

/** Armas que lleva (para la tabla de armas). */
export function armasDe(b: BandaMordheimDatos, g: GuerreroM): string[] {
  const d = datosDe(b, g);
  if (!d) return [];
  const nombres = d.clase === 'espada'
    ? [...(d.t.equipoFijo ?? []), ...(d.t.opciones?.find(o => o.nombre === g.eleccion)?.armas ?? [])]
    : [...(d.t.lista ? ['Daga'] : []), ...Object.keys(g.equipo)];
  return [...new Set(nombres)].filter(n => CATALOGO_M[n]?.tipo === 'cc' || CATALOGO_M[n]?.tipo === 'proyectil');
}

/** Todo el equipo cuyas reglas hay que mostrar (armas, armaduras y equipo diverso). */
export function equipoConReglas(b: BandaMordheimDatos, g: GuerreroM): string[] {
  const d = datosDe(b, g);
  if (!d) return [];
  const nombres = d.clase === 'espada'
    ? [...(d.t.equipoFijo ?? []), ...(d.t.opciones?.find(o => o.nombre === g.eleccion)?.armas ?? [])]
    : [...(d.t.lista ? ['Daga'] : []), ...Object.keys(g.equipo)];
  return [...new Set(nombres)].filter(n => CATALOGO_M[n]);
}

/** Equipo elegido como texto: "Daga, Espada, Escudo". */
export function equipoTexto(b: BandaMordheimDatos, g: GuerreroM): string[] {
  const d = datosDe(b, g);
  if (!d) return [];
  if (d.clase === 'espada') return [...(d.t.equipoFijo ?? []), ...(g.eleccion ? [g.eleccion] : []), ...(g.otros ?? [])];
  const conDaga = !!d.t.lista;
  const out = conDaga ? ['Daga'] : [];
  for (const [n, q] of Object.entries(g.equipo)) {
    if (q <= 0) continue;
    if (n === 'Daga' && conDaga) { out[0] = `${q + 1}x Daga`; continue; }
    out.push(q > 1 ? `${q}x ${n}` : n);
  }
  return [...out, ...(g.otros ?? [])];
}

/** Problemas de un guerrero concreto (armas, armaduras, mutaciones, grupo, atributos). */
export function problemasGuerrero(b: BandaMordheimDatos, g: GuerreroM): string[] {
  const d = datosDe(b, g);
  if (!d) return ['Tipo de guerrero desconocido.'];
  const { t, heroe, clase } = d;
  const out: string[] = [];
  const max = t.raza ? MAXIMOS_M[t.raza] : null;
  for (const a of ATRIBUTOS) {
    const v = g.avances?.[a.clave] ?? 0;
    if (!v) continue;
    if (clase === 'secuaz' && v > 1) out.push(`Un Secuaz solo puede mejorar +1 cada atributo (${a.clave}).`);
    if (max && t.perfil[a.clave] + v > max[a.clave]) out.push(`${a.clave} supera el máximo de su raza (${max[a.clave]}).`);
  }
  if (clase === 'espada') return out;
  let cc = 0, pr = 0;
  const clases: Record<string, number> = {};
  for (const [n, q] of Object.entries(g.equipo)) {
    const a = CATALOGO_M[n];
    if (!a || q <= 0) continue;
    if (a.tipo === 'cc') cc += q;
    else if (a.tipo === 'proyectil') pr += q;
    else if (a.clase) clases[a.clase] = (clases[a.clase] ?? 0) + q;
    if (!heroe && !equipoDisponible(b, t, false).some(i => i.nombre === n)) out.push(`Solo los Héroes pueden llevar ${n}.`);
  }
  if (cc > 2) out.push('Máximo 2 armas de cuerpo a cuerpo (aparte de la Daga gratis).');
  if (pr > 2) out.push('Máximo 2 armas de proyectiles (una Ristra cuenta como una).');
  if ((clases.cuerpo ?? 0) > 1) out.push('Solo una armadura (Ligera o Pesada).');
  if ((clases.escudo ?? 0) > 1) out.push('Solo un Escudo.');
  if ((clases.rodela ?? 0) > 1) out.push('Solo una Rodela.');
  if ((clases.casco ?? 0) > 1) out.push('Solo un Casco.');
  if (g.equipo['Garras de Combate'] && cc > g.equipo['Garras de Combate']) out.push('Con Garras de Combate no se pueden usar otras armas.');
  if ((g.equipo['Martillo de Guerra Sigmarita'] ?? 0) > 1 && !['matriarca', 'superiora'].includes(t.id)) out.push('Solo la Matriarca y las Hermanas Superioras pueden llevar dos Martillos de Guerra.');
  if (t.mutaciones && g.mutaciones.length < t.mutaciones.min) out.push(`Debe tener al menos ${t.mutaciones.min} mutación.`);
  if (clase === 'secuaz') {
    if (g.cantidad < 1) out.push('El grupo debe tener al menos una miniatura.');
    if (t.grupo !== null && g.cantidad > t.grupo) out.push(`Un grupo de ${t.nombre} tiene como máximo ${t.grupo} miniaturas.`);
  }
  return out;
}

/** Problemas de toda la banda. */
export function problemasListaM(l: ListaMordheim): string[] {
  const b = bandaDe(l);
  if (!b) return ['Banda desconocida.'];
  const out: string[] = [];
  const n = numGuerreros(l), max = maxGuerreros(l);
  if (n < 3 && !l.campana) out.push('La banda debe tener al menos 3 guerreros.');
  if (n > max) out.push(`Máximo ${max} guerreros en la banda (tienes ${n}).`);
  if (l.campana) {
    if (l.campana.tesoro < 0) out.push(`El tesoro está en negativo (${l.campana.tesoro} co).`);
  } else {
    const gastado = costeTotal(l), oro = oroDisponible(l);
    if (gastado > oro) out.push(`Te has pasado ${gastado - oro} coronas de oro.`);
  }
  for (const [t, heroe] of [...b.heroes.map(x => [x, true] as const), ...b.secuaces.map(x => [x, false] as const)]) {
    const q = vivos(l).filter(g => g.tipo === t.id && !g.promovido).reduce((s, g) => s + g.cantidad, 0);
    if (q < t.min && !l.campana) out.push(`Falta ${t.jefe ? 'el jefe: ' : ''}${t.nombre}.`);
    if (t.max !== null && q > t.max) out.push(`Máximo ${t.max} ${t.nombre}${heroe ? '' : ' en la banda'} (tienes ${q}).`);
  }
  const heroes = vivos(l).filter(g => datosDe(b, g)?.heroe).length;
  if (heroes > 6) out.push('Máximo 6 Héroes (el jefe y otros cinco).');
  const permitidas = espadasDisponibles(b);
  for (const e of ESPADAS_M) {
    const q = vivos(l).filter(g => g.tipo === ESPADA + e.id).length;
    if (q > 1) out.push(`Solo puedes contratar un ${e.nombre}.`);
    if (q && !permitidas.includes(e)) out.push(`${b.nombre} no puede contratar ${e.nombre}.`);
  }
  vivos(l).forEach(g => {
    const p = problemasGuerrero(b, g);
    if (p.length) out.push(`${g.nombre || datosDe(b, g)?.t.nombre}: ${p.join(' ')}`);
  });
  return out;
}

/** Guerreros de una clase, en el orden de la banda. */
export const deClase = (l: ListaMordheim, c: Clase) => {
  const b = bandaDe(l);
  return l.guerreros.filter(g => datosDe(b, g)?.clase === c);
};

/** Texto plano para copiar la banda. */
export function listaComoTexto(l: ListaMordheim): string {
  const b = bandaDe(l);
  const cab = l.campana
    ? `Tesoro ${l.campana.tesoro} co · Piedra bruja ${l.campana.piedra} · ${l.campana.partidas.length} partidas`
    : `${costeTotal(l)}/${oroDisponible(l)} coronas de oro`;
  const lineas = [`${l.nombre} — ${b.nombre}`, `${cab} · ${numGuerreros(l)} guerreros · Valor de banda ${valorBanda(l)}`, ''];
  for (const [titulo, c] of [['HÉROES', 'heroe'], ['SECUACES', 'secuaz'], ['ESPADAS DE ALQUILER', 'espada']] as const) {
    const gs = deClase(l, c).filter(g => !g.muerto);
    if (!gs.length) continue;
    lineas.push(titulo);
    for (const g of gs) {
      const t = datosDe(b, g)!.t;
      const eq = [...equipoTexto(b, g), ...g.mutaciones, ...(g.habilidades ?? []), ...(g.hechizos ?? []), ...(g.lesiones ?? [])];
      const exp = l.campana && ganaExp(t) ? ` · Exp ${expDe(b, g)}` : '';
      lineas.push(`- ${g.cantidad > 1 ? `${g.cantidad}x ` : ''}${g.nombre ? `${g.nombre} (${t.nombre})` : t.nombre}: ${costeGuerrero(b, g)} co${exp}${eq.length ? ` · ${eq.join(', ')}` : ''}`);
    }
    lineas.push('');
  }
  if (l.campana?.almacen.length) lineas.push(`Almacén: ${l.campana.almacen.join(', ')}`);
  return lineas.join('\n').trim();
}

// ===================== Campaña =====================

/** Experiencia actual; si no se ha anotado, la inicial de la lista de la banda (Héroes) o 0. */
export function expDe(b: BandaMordheimDatos, g: GuerreroM): number {
  if (g.exp !== undefined) return g.exp;
  const d = datosDe(b, g);
  return d?.clase === 'heroe' ? d.t.exp : 0;
}

/** ¿Este guerrero gana experiencia? (los animales, Zombis, Ratas Ogro… no) */
export const ganaExp = (t: TipoGuerrero) => !t.animal && t.raza !== null;

/** Desarrollos ganados con la experiencia, los ya anotados y la siguiente casilla gruesa. */
export function desarrollos(b: BandaMordheimDatos, g: GuerreroM) {
  const d = datosDe(b, g)!;
  const exp = expDe(b, g);
  const base = g.expBase ?? (d.clase === 'heroe' && !g.promovido ? d.t.exp : 0);
  // Las Espadas de Alquiler ganan experiencia como los Secuaces (y tiran en la tabla de Héroes)
  const u = d.clase === 'heroe' ? UMBRALES_M.heroe : UMBRALES_M.secuaz;
  const ganados = u.filter(x => x > base && x <= exp).length;
  const iniciales = d.clase === 'espada' && d.t.id === 'hechicero' ? 2 : d.t.hechicero ? 1 : 0;
  const hechizosExtra = Math.max(0, (g.hechizos?.length ?? 0) - iniciales);
  const hechos = Object.values(g.avances ?? {}).reduce((s, v) => s + (v ?? 0), 0) + (g.habilidades?.length ?? 0) + hechizosExtra;
  return { ganados, hechos, pendientes: Math.max(0, ganados - hechos), siguiente: u.find(x => x > exp) ?? null };
}

/** Perfil con los desarrollos y las heridas graves aplicados. */
export function perfilEfectivo(b: BandaMordheimDatos, g: GuerreroM): Record<Atributo, { valor: number; base: number; cambia: boolean }> {
  const t = datosDe(b, g)!.t;
  const out = {} as Record<Atributo, { valor: number; base: number; cambia: boolean }>;
  for (const a of ATRIBUTOS) {
    let v = t.perfil[a.clave] + (g.avances?.[a.clave] ?? 0);
    for (const n of g.lesiones ?? []) v += LESIONES_M.find(x => x.nombre === n)?.mod?.[a.clave] ?? 0;
    out[a.clave] = { valor: Math.max(0, v), base: t.perfil[a.clave], cambia: v !== t.perfil[a.clave] };
  }
  return out;
}

/** Listas de habilidades a las que tiene acceso (las del tipo o las elegidas al ascender). */
export function listasHabilidades(b: BandaMordheimDatos, g: GuerreroM): string[] {
  const d = datosDe(b, g);
  if (!d || d.clase === 'secuaz') return [];
  return g.promovido ? g.listasHab ?? [] : d.t.habilidades ?? [];
}

/** Listas de habilidades de Héroe que existen en la banda (para elegir dos al ascender a un Secuaz). */
export const listasDeLaBanda = (b: BandaMordheimDatos) => [...new Set(b.heroes.flatMap(h => h.habilidades ?? []))];

/** Empieza la campaña: el oro sobrante pasa al tesoro y se fija la experiencia de cada guerrero. */
export function empezarCampana(l: ListaMordheim) {
  const b = bandaDe(l);
  l.campana = { tesoro: oroDisponible(l) - costeTotal(l), piedra: 0, partidas: [], almacen: [], inicio: Date.now() };
  for (const g of l.guerreros) g.exp = expDe(b, g);
}

/** «El chaval tiene talento»: una miniatura del grupo pasa a ser un Héroe nuevo. */
export function ascender(l: ListaMordheim, uid: string, listas: string[]): GuerreroM | null {
  const g = l.guerreros.find(x => x.uid === uid);
  if (!g) return null;
  const b = bandaDe(l);
  const exp = expDe(b, g);
  const h: GuerreroM = { ...structuredClone(g), uid: nuevoId(), cantidad: 1, promovido: true, listasHab: listas, exp, expBase: exp, habilidades: [], nombre: '' };
  g.cantidad -= 1;
  if (g.cantidad <= 0) l.guerreros = l.guerreros.filter(x => x.uid !== uid);
  l.guerreros.push(h);
  return h;
}

/** Experiencia extra por peleas desiguales según la diferencia de valor de banda. */
export function bonusPeleaDesigual(valorPropio: number, valorRival: number, tabla: { hasta: number | null; mod: number }[]): number {
  const dif = valorRival - valorPropio;
  if (dif <= 0) return 0;
  return tabla.find(f => f.hasta === null || dif <= f.hasta)?.mod ?? 0;
}
