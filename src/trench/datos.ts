import type { FaccionTC, IndiceTC, PerfilPertrecho, Regla, UnidadTC } from './tipos';
import indice from '../data/trench/indice.json';
import estandar from '../data/trench/pertrechos.json';
import mercenarios from '../data/trench/mercenarios.json';

const archivos = import.meta.glob('../data/trench/facciones/*.json', { eager: true, import: 'default' }) as Record<string, FaccionTC>;

export const INDICE_TC = indice as IndiceTC[];
export const FACCIONES_TC: Record<string, FaccionTC> = Object.fromEntries(Object.values(archivos).map(f => [f.id, f]));
/** Perfiles de los Pertrechos estándar del reglamento */
export const PERTRECHOS_TC: Record<string, PerfilPertrecho> = Object.fromEntries((estandar as PerfilPertrecho[]).map(p => [p.nombre, p]));
const M = mercenarios as unknown as { reglas: Regla[]; unidades: UnidadTC[] };
export const MERCENARIOS_TC = M.unidades;
export const REGLAS_MERCENARIOS = M.reglas;
