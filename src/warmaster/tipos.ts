// ===== Warmaster Revolution: datos de los ejércitos (src/data/warmaster) y listas del usuario =====

export type TipoWM =
  | 'infanteria' | 'caballeria' | 'carro' | 'monstruo' | 'artilleria' | 'maquina'
  | 'general' | 'heroe' | 'hechicero'
  | 'montura-monstruosa' | 'montura-carro' | 'montura-especial' | 'mejora-especial';

export const NOMBRE_TIPO: Record<TipoWM, string> = {
  infanteria: 'Infantería', caballeria: 'Caballería', carro: 'Carro', monstruo: 'Monstruo', artilleria: 'Artillería', maquina: 'Máquina',
  general: 'General', heroe: 'Héroe', hechicero: 'Hechicero',
  'montura-monstruosa': 'Montura monstruosa', 'montura-carro': 'Montura de carro', 'montura-especial': 'Montura especial', 'mejora-especial': 'Mejora especial',
};

export interface UnidadWM {
  nombre: string;
  tipo: TipoWM;
  ataques: string;
  impactos: string;
  armadura: string;
  mando: string;
  tamano: string;
  /** null: no se compra (se invoca con un hechizo) */
  coste: number | null;
  /** Mínimo y máximo por cada 1000 puntos (null = sin límite) */
  min: number | null;
  max: number | null;
  /** Números de las reglas especiales del ejército */
  reglas: string[];
  /** Monturas y mejoras especiales: quién puede llevarlas (General, Héroe, Hechicero o nombres de unidades) */
  para?: string[];
  /** Peanas que se añaden a otra unidad (Hostigadores, Mastines…) */
  agregadoA?: string[];
  invocada?: boolean;
  sinObjetos?: boolean;
  /** Máximo en todo el ejército, sean cuales sean los puntos */
  maxEjercito?: number;
}

export interface MejoraWM { nombre: string; coste: number; para: string; max: number; texto: string }

export interface EjercitoWM {
  id: string;
  nombre: string;
  en: string;
  unidades: UnidadWM[];
  reglasEjercito: [string, string][];
  reglas: Record<string, [string, string]>;
  /** [nombre, dificultad, alcance, texto] */
  hechizos: [string, string, string, string][];
  mejoras?: MejoraWM[];
  /** Límites conjuntos por cada 1000 puntos */
  maxConjunto?: { unidades: string[]; max: number; texto: string }[];
  /** Solo estas unidades cuentan para la retirada (Bretonia) */
  rupturaSolo?: string[];
  rupturaExcluye?: string[];
  rupturaExtra?: number;
  monturasExcluye?: string[];
  // --- Regimientos de Renombre ---
  aliados?: Record<string, boolean[]>;
  cuentaComo?: string[];
  incompatibles?: [string, string][];
  sinEnanosPerrosDeGuerra?: string[];
}

export interface VarianteObjeto {
  id: string;
  nombre: string;
  coste: number;
  cond: { ataquesMin?: number; ataquesMax?: number; ataques?: number[]; armadura?: string[]; impactos?: number[] };
  nota: string;
}

export interface ObjetoWM {
  id: string;
  nombre: string;
  tipo: 'estandarte' | 'arma' | 'artefacto';
  coste?: number;
  /** Quién puede llevarlo: General, Hechicero o nombres de unidades */
  solo?: string[];
  texto: string;
  variantes?: VarianteObjeto[];
}

export interface IndiceWM { id: string; nombre: string }

/** Una unidad o personaje de la lista del usuario */
export interface EntradaWM {
  uid: string;
  unidad: string;
  /** Regimiento de Renombre contratado */
  ror?: boolean;
  objeto?: string;
  montura?: string;
  /** Mejora especial (Señor Hechicero, Santuario…) */
  especial?: string;
  /** Mejoras del ejército (Piedra del Juramento, Poderes de Hechicero…) */
  mejoras?: string[];
  /** Peana añadida (Hostigadores, Mastines de Guerra…) */
  agregado?: string;
}

export interface ListaWarmaster {
  juego: 'warmaster';
  id: string;
  nombre: string;
  ejercito: string;
  puntos: number;
  unidades: EntradaWM[];
  actualizada: number;
}
