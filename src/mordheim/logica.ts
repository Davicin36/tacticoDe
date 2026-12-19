// Mordheim: coste en coronas de oro, valor de banda y comprobaciones de la banda inicial.
import type { BandaMordheimDatos, GuerreroM, ItemLista, ListaMordheim, TipoGuerrero } from './tipos';
import { BANDAS_MORDHEIM, CATALOGO_M } from './datos';
import { nuevoId } from '../logic/banda';

export const bandaDe = (l: ListaMordheim): BandaMordheimDatos => BANDAS_MORDHEIM[l.banda];

export function tipoDe(b: BandaMordheimDatos, id: string): { t: TipoGuerrero; heroe: boolean } | undefined {
  const h = b.heroes.find(x => x.id === id);
  if (h) return { t: h, heroe: true };
  const s = b.secuaces.find(x => x.id === id);
  return s && { t: s, heroe: false };
}

export function nuevaListaMordheim(nombre: string, banda: string, oro: number): ListaMordheim {
  return { juego: 'mordheim', id: nuevoId(), nombre, banda, oro, guerreros: [], actualizada: Date.now() };
}

export function nuevoGuerrero(t: TipoGuerrero): GuerreroM {
  return { uid: nuevoId(), tipo: t.id, nombre: '', cantidad: 1, equipo: {}, mutaciones: [] };
}

/** Coronas disponibles: Marienburgo tiene 600 en campaña (500) o un 20 % más en batallas sueltas. */
export function oroDisponible(l: ListaMordheim): number {
  const b = bandaDe(l);
  if (!b?.bonusOro) return l.oro;
  return l.oro === 500 ? 600 : Math.round(l.oro * 1.2);
}

/** Artículos de la lista de equipo que puede comprar este guerrero. */
export function equipoDisponible(b: BandaMordheimDatos, t: TipoGuerrero, heroe: boolean): ItemLista[] {
  if (!t.lista) return [];
  return (b.listas[t.lista]?.items ?? []).filter(i => {
    if (i.soloHeroes && !heroe) return false;
    if (t.sinArmadura && CATALOGO_M[i.nombre]?.tipo === 'armadura') return false;
    return true;
  });
}

const precio = (b: BandaMordheimDatos, t: TipoGuerrero, nombre: string) =>
  (t.lista ? b.listas[t.lista]?.items.find(i => i.nombre === nombre)?.coste : undefined) ?? 0;

/** Mutaciones: la más cara a precio normal y las demás al doble (lo que haría cualquier jugador). */
export function costeMutaciones(b: BandaMordheimDatos, g: GuerreroM): number {
  const cs = g.mutaciones.map(n => b.mutaciones?.find(m => m.nombre === n)?.coste ?? 0).sort((x, y) => y - x);
  return cs.reduce((s, c, i) => s + (i === 0 ? c : c * 2), 0);
}

/** Coste de una miniatura con su equipo (sin multiplicar por el grupo). */
export function costeUnidad(b: BandaMordheimDatos, g: GuerreroM): number {
  const d = tipoDe(b, g.tipo);
  if (!d) return 0;
  let c = d.t.coste + costeMutaciones(b, g);
  for (const [n, q] of Object.entries(g.equipo)) c += precio(b, d.t, n) * q;
  return c;
}

export const costeGuerrero = (b: BandaMordheimDatos, g: GuerreroM) => costeUnidad(b, g) * g.cantidad;
export const costeTotal = (l: ListaMordheim) => {
  const b = bandaDe(l);
  return b ? l.guerreros.reduce((s, g) => s + costeGuerrero(b, g), 0) : 0;
};
export const numGuerreros = (l: ListaMordheim) => l.guerreros.reduce((s, g) => s + g.cantidad, 0);

/** Valor de banda: 5 por guerrero (20 las criaturas grandes) más la experiencia acumulada. */
export function valorBanda(l: ListaMordheim): number {
  const b = bandaDe(l);
  if (!b) return 0;
  return l.guerreros.reduce((s, g) => {
    const d = tipoDe(b, g.tipo);
    if (!d) return s;
    return s + g.cantidad * ((d.t.grande ? 20 : 5) + (d.heroe ? d.t.exp : 0));
  }, 0);
}

/** Equipo elegido como texto: "Espada, Escudo, 2x Daga". */
export function equipoTexto(g: GuerreroM, conDaga: boolean): string[] {
  const out = conDaga ? ['Daga'] : [];
  for (const [n, q] of Object.entries(g.equipo)) {
    if (q <= 0) continue;
    const total = n === 'Daga' && conDaga ? q + 1 : q;
    if (n === 'Daga' && conDaga) { out[0] = total > 1 ? `${total}x Daga` : 'Daga'; continue; }
    out.push(q > 1 ? `${q}x ${n}` : n);
  }
  return out;
}

/** Problemas de un guerrero concreto (armas, armaduras, mutaciones, grupo). */
export function problemasGuerrero(b: BandaMordheimDatos, g: GuerreroM): string[] {
  const d = tipoDe(b, g.tipo);
  if (!d) return ['Tipo de guerrero desconocido.'];
  const { t, heroe } = d;
  const out: string[] = [];
  let cc = 0, pr = 0;
  const clases: Record<string, number> = {};
  for (const [n, q] of Object.entries(g.equipo)) {
    const a = CATALOGO_M[n];
    if (!a || q <= 0) continue;
    if (a.tipo === 'cc') cc += q;
    else if (a.tipo === 'proyectil') pr += q;
    else if (a.clase) clases[a.clase] = (clases[a.clase] ?? 0) + q;
  }
  if (cc > 2) out.push('Máximo 2 armas de cuerpo a cuerpo (aparte de la Daga gratis).');
  if (pr > 2) out.push('Máximo 2 armas de proyectiles (una Ristra cuenta como una).');
  if ((clases.cuerpo ?? 0) > 1) out.push('Solo una armadura (Ligera o Pesada).');
  for (const c of ['escudo', 'rodela', 'casco'] as const) if ((clases[c] ?? 0) > 1) out.push(`Solo un${c === 'casco' ? '' : 'a'} ${c === 'escudo' ? 'Escudo' : c === 'rodela' ? 'Rodela' : 'Casco'}.`);
  if (g.equipo['Garras de Combate'] && cc > g.equipo['Garras de Combate']) out.push('Con Garras de Combate no se pueden usar otras armas.');
  if ((g.equipo['Martillo de Guerra Sigmarita'] ?? 0) > 1 && !['matriarca', 'superiora'].includes(t.id)) out.push('Solo la Matriarca y las Hermanas Superioras pueden llevar dos Martillos de Guerra.');
  if (t.mutaciones && g.mutaciones.length < t.mutaciones.min) out.push(`Debe tener al menos ${t.mutaciones.min} mutación.`);
  if (!heroe) {
    if (g.cantidad < 1) out.push('El grupo debe tener al menos una miniatura.');
    if (t.grupo !== null && g.cantidad > t.grupo) out.push(`Un grupo de ${t.nombre} tiene como máximo ${t.grupo} miniaturas.`);
  }
  return out;
}

/** Problemas de toda la banda inicial. */
export function problemasListaM(l: ListaMordheim): string[] {
  const b = bandaDe(l);
  if (!b) return ['Banda desconocida.'];
  const out: string[] = [];
  const n = numGuerreros(l);
  if (n < 3) out.push('La banda debe tener al menos 3 guerreros.');
  if (n > b.maxGuerreros) out.push(`Máximo ${b.maxGuerreros} guerreros en la banda (tienes ${n}).`);
  const gastado = costeTotal(l), oro = oroDisponible(l);
  if (gastado > oro) out.push(`Te has pasado ${gastado - oro} coronas de oro.`);
  for (const [t, heroe] of [...b.heroes.map(x => [x, true] as const), ...b.secuaces.map(x => [x, false] as const)]) {
    const q = l.guerreros.filter(g => g.tipo === t.id).reduce((s, g) => s + g.cantidad, 0);
    if (q < t.min) out.push(`Falta ${t.jefe ? 'el jefe: ' : ''}${t.nombre}.`);
    if (t.max !== null && q > t.max) out.push(`Máximo ${t.max} ${t.nombre}${heroe ? '' : ' en la banda'} (tienes ${q}).`);
  }
  const heroes = l.guerreros.filter(g => b.heroes.some(h => h.id === g.tipo)).length;
  if (heroes > 6) out.push('Máximo 6 Héroes (el jefe y otros cinco).');
  l.guerreros.forEach(g => {
    const p = problemasGuerrero(b, g);
    if (p.length) out.push(`${g.nombre || tipoDe(b, g.tipo)?.t.nombre}: ${p.join(' ')}`);
  });
  return out;
}

/** Texto plano para copiar la banda. */
export function listaComoTexto(l: ListaMordheim): string {
  const b = bandaDe(l);
  const lineas = [`${l.nombre} — ${b.nombre}`, `${costeTotal(l)}/${oroDisponible(l)} coronas de oro · ${numGuerreros(l)} guerreros · Valor de banda ${valorBanda(l)}`, ''];
  for (const [titulo, tipos] of [['HÉROES', b.heroes], ['SECUACES', b.secuaces]] as const) {
    const gs = l.guerreros.filter(g => tipos.some(t => t.id === g.tipo));
    if (!gs.length) continue;
    lineas.push(titulo);
    for (const g of gs) {
      const t = tipoDe(b, g.tipo)!.t;
      const eq = [...equipoTexto(g, !!t.lista), ...g.mutaciones];
      lineas.push(`- ${g.cantidad > 1 ? `${g.cantidad}x ` : ''}${g.nombre ? `${g.nombre} (${t.nombre})` : t.nombre}: ${costeGuerrero(b, g)} co${eq.length ? ` · ${eq.join(', ')}` : ''}`);
    }
    lineas.push('');
  }
  return lineas.join('\n').trim();
}
