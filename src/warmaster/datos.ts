import type { EjercitoWM, IndiceWM, ObjetoWM } from './tipos';
import indice from '../data/warmaster/indice.json';
import objetos from '../data/warmaster/objetos.json';

const archivos = import.meta.glob('../data/warmaster/ejercitos/*.json', { eager: true, import: 'default' }) as Record<string, EjercitoWM>;

export const INDICE_WM = indice as IndiceWM[];
export const EJERCITOS_WM: Record<string, EjercitoWM> = Object.fromEntries(Object.values(archivos).map(e => [e.id, e]));
export const REGIMIENTOS = EJERCITOS_WM['regiments-of-renown'];
export const OBJETOS_WM = objetos.objetos as ObjetoWM[];
export const REGLAS_OBJETOS = objetos.reglas as [string, string][];
