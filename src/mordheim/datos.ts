import type { ArticuloCatalogo, Atributo, BandaMordheimDatos, IndiceMordheim, LesionM, ObjetoMisc, ReglaM, TipoGuerrero } from './tipos';
import indice from '../data/mordheim/indice.json';
import equipo from '../data/mordheim/equipo.json';

const archivos = import.meta.glob('../data/mordheim/bandas/*.json', { eager: true, import: 'default' }) as Record<string, BandaMordheimDatos>;

export const INDICE_MORDHEIM = indice as IndiceMordheim[];
export const BANDAS_MORDHEIM: Record<string, BandaMordheimDatos> =
  Object.fromEntries(Object.values(archivos).map(b => [b.id, b]));
export const CATALOGO_M: Record<string, ArticuloCatalogo> =
  Object.fromEntries((equipo.catalogo as ArticuloCatalogo[]).map(a => [a.nombre, a]));
export const REGLAS_EQUIPO_M = equipo.reglas as Record<string, string>;
export const HABILIDADES_M = equipo.habilidades as Record<string, ReglaM[]>;
export const LESIONES_M = equipo.lesiones as LesionM[];
export const HECHIZOS_M = equipo.hechizos as Record<string, string[]>;
export const MAXIMOS_M = equipo.maximos as Record<string, Record<Atributo, number>>;
export const UMBRALES_M = equipo.umbrales as { heroe: number[]; secuaz: number[] };
export const PELEAS_DESIGUALES = equipo.pelesDesiguales as { hasta: number | null; mod: number }[];
export const MISC_M = equipo.miscelanea as ObjetoMisc[];
export const ESPADAS_M = equipo.espadas as TipoGuerrero[];
