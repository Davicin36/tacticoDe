import type { ArticuloCatalogo, BandaMordheimDatos, IndiceMordheim } from './tipos';
import indice from '../data/mordheim/indice.json';
import equipo from '../data/mordheim/equipo.json';

const archivos = import.meta.glob('../data/mordheim/bandas/*.json', { eager: true, import: 'default' }) as Record<string, BandaMordheimDatos>;

export const INDICE_MORDHEIM = indice as IndiceMordheim[];
export const BANDAS_MORDHEIM: Record<string, BandaMordheimDatos> =
  Object.fromEntries(Object.values(archivos).map(b => [b.id, b]));
export const CATALOGO_M: Record<string, ArticuloCatalogo> =
  Object.fromEntries((equipo.catalogo as ArticuloCatalogo[]).map(a => [a.nombre, a]));
export const REGLAS_EQUIPO_M = equipo.reglas as Record<string, string>;
