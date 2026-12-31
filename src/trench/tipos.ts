// ===== Trench Crusade: facciones (src/data/trench) y bandas del usuario =====

export type Moneda = 'd' | 'g'; // ducados ♛ o Puntos de Gloria ☼
export type Regla = [string, string];

export interface Estipulaciones {
  limite?: number;
  /** «Solo X»: nombres de Entradas de Banda o Palabras Clave */
  solo?: string[];
  tocado?: boolean;
  bayoneta?: boolean;
  comboEscudo?: boolean;
}

export interface ItemArmeria extends Estipulaciones {
  nombre: string;
  en: string;
  cat: string;
  coste: number;
  moneda: Moneda;
  restr: string;
}

export interface PerfilPertrecho {
  nombre: string;
  en: string;
  tipo: string;
  alcance: string;
  claves: string;
  reglas: Regla[];
  cat?: string;
  /** Pertrechos propios de una unidad que se compran aparte */
  coste?: number;
  moneda?: Moneda;
}

export interface MejoraTC extends Estipulaciones {
  nombre: string;
  coste: number;
  moneda: Moneda;
  texto: string;
  restr?: string;
}

export interface PoderTC extends Estipulaciones {
  nombre: string;
  en: string;
  coste: number;
  moneda: Moneda;
  clase: string;
  restr: string;
  texto: Regla[];
}

export interface UnidadTC {
  nombre: string;
  en: string;
  min: number;
  max: number | null;
  coste: number | null;
  moneda: Moneda | null;
  mov: string;
  dist: string;
  cac: string;
  arm: string;
  peana: string;
  desc: string;
  pertrechos: string;
  poderes: string;
  capacidades: Regla[];
  claves: string;
  mejoras?: MejoraTC[];
  propios?: PerfilPertrecho[];
  /** Pertrechos estándar con los que siempre empieza */
  fijos?: string[];
  sinArmeria?: boolean;
  // Mercenarios
  para?: string[];
  alineamiento?: string;
  // Entradas derivadas de otra (variantes)
  base?: string;
  nota?: string;
  mercenario?: boolean;
}

export interface Derivada {
  nombre: string;
  en: string;
  base: string;
  min: number;
  max: number | null;
  coste?: number;
  moneda?: Moneda;
  dist?: string;
  cac?: string;
  claves?: string;
  quitarClaves?: string[];
  texto: string;
}

export interface VarianteTC {
  id: string;
  nombre: string;
  en: string;
  reglas: Regla[];
  armeria: ItemArmeria[];
  armeriaCompleta: boolean;
  propios: PerfilPertrecho[];
  unidades: UnidadTC[];
  poderes: PoderTC[];
  mejoras?: MejoraTC[];
  limites?: Record<string, [number, number | null]>;
  excluir?: string[];
  derivadas?: Derivada[];
  prohibidos?: string[];
  costes?: Record<string, [number, Moneda]>;
  sinMercenarios?: string[] | 'todos';
  mercenarios?: Record<string, [number, number]>;
  notasReclutamiento?: Regla[];
  /** Ducados y Gloria iniciales distintos de 700 ♛ */
  inicio?: { ducados: number; gloria: number };
}

export interface FaccionTC {
  id: string;
  nombre: string;
  en: string;
  clave: string;
  alineamiento: string;
  crear: string;
  reglas: Regla[];
  armeria: ItemArmeria[];
  propios: PerfilPertrecho[];
  unidades: UnidadTC[];
  poderes: PoderTC[];
  mejoras?: MejoraTC[];
  variantes: VarianteTC[];
}

export interface IndiceTC { id: string; nombre: string; alineamiento: string; variantes: { id: string; nombre: string }[] }

/** Una miniatura de la banda del usuario */
export interface MiembroTC {
  uid: string;
  unidad: string;
  mercenario?: boolean;
  /** Nombres de Pertrechos de la Armería (pueden repetirse) */
  equipo: string[];
  /** Pertrechos propios de la unidad que se compran aparte */
  propios?: string[];
  mejoras?: string[];
  poderes?: string[];
}

export interface ListaTrench {
  juego: 'trench';
  id: string;
  nombre: string;
  faccion: string;
  variante?: string;
  ducados: number;
  gloria: number;
  miembros: MiembroTC[];
  actualizada: number;
}
