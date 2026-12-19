// ===== Mordheim: datos del reglamento (src/data/mordheim) y bandas del usuario =====

export type Atributo = 'M' | 'HA' | 'HP' | 'F' | 'R' | 'H' | 'I' | 'A' | 'L';
export const ATRIBUTOS: { clave: Atributo; nombre: string }[] = [
  { clave: 'M', nombre: 'Movimiento' }, { clave: 'HA', nombre: 'Habilidad de Armas' }, { clave: 'HP', nombre: 'Habilidad de Proyectiles' },
  { clave: 'F', nombre: 'Fuerza' }, { clave: 'R', nombre: 'Resistencia' }, { clave: 'H', nombre: 'Heridas' },
  { clave: 'I', nombre: 'Iniciativa' }, { clave: 'A', nombre: 'Ataques' }, { clave: 'L', nombre: 'Liderazgo' },
];

export interface ReglaM { nombre: string; texto: string }

export interface ArticuloCatalogo {
  nombre: string;
  tipo: 'cc' | 'proyectil' | 'armadura' | 'equipo';
  alcance: string;
  fuerza: string;
  reglas: string[];
  /** Armaduras: cuerpo, escudo, rodela o casco (solo una de cada) */
  clase?: 'cuerpo' | 'escudo' | 'rodela' | 'casco';
  nota?: string;
}

export interface ItemLista {
  nombre: string;
  coste: number;
  /** Solo pueden comprarlo los Héroes */
  soloHeroes?: boolean;
}

export interface TipoGuerrero {
  id: string;
  nombre: string;
  coste: number;
  min: number;
  max: number | null;
  perfil: Record<Atributo, number>;
  /** Lista de equipo que puede usar (null = no usa armas ni armaduras) */
  lista: string | null;
  exp: number;
  reglas: ReglaM[];
  habilidades?: string[];
  jefe?: boolean;
  hechicero?: string;
  mutaciones?: { min: number };
  /** Animales y criaturas sin experiencia */
  animal?: boolean;
  /** Criatura grande: vale 20 en el valor de banda */
  grande?: boolean;
  sinArmadura?: boolean;
  /** Raza para los atributos máximos (null = no gana experiencia) */
  raza?: string | null;
  /** Tamaño máximo del grupo de Secuaces (null = sin límite) */
  grupo: number | null;
  // --- Espadas de Alquiler ---
  mantenimiento?: number;
  /** Lo que suma al valor de banda (más su experiencia) */
  valor?: number;
  equipoFijo?: string[];
  /** Bandas que pueden contratarlo (null = todas salvo las excluidas) */
  patrones?: string[] | null;
  excluye?: string[];
  opciones?: { nombre: string; armas: string[] }[];
  habilidadesPropias?: ReglaM[];
  nota?: string;
  /** Suma al máximo de guerreros (Halfling, Libro de Cocina) */
  maxGuerreros?: number;
}

export interface ObjetoMisc {
  nombre: string;
  coste: number;
  /** Parte variable del precio por rareza (+3D6…) */
  variable: string;
  rareza: string;
  texto: string;
  excluye?: string[];
  solo?: string[];
  humanos?: boolean;
  maxGuerreros?: number;
}

export interface Mutacion { nombre: string; coste: number; texto: string }

export interface BandaMordheimDatos {
  id: string;
  nombre: string;
  familia: string;
  oro: number;
  /** Marienburgo: +100 co en campaña o +20 % en batallas sueltas */
  bonusOro?: boolean;
  maxGuerreros: number;
  reglas: ReglaM[];
  listas: Record<string, { nombre: string; items: ItemLista[] }>;
  mutaciones?: Mutacion[];
  /** Lista de habilidades propia de la banda (Hermanas, Skavens) */
  habilidadesEspeciales?: ReglaM[];
  heroes: TipoGuerrero[];
  secuaces: TipoGuerrero[];
}

export interface LesionM { nombre: string; texto: string; mod?: Partial<Record<Atributo, number>> }

export interface IndiceMordheim { id: string; nombre: string; familia: string; oro: number; maxGuerreros: number }

/** Un Héroe o un grupo de Secuaces de la banda del usuario */
export interface GuerreroM {
  uid: string;
  tipo: string;
  nombre: string;
  /** Nº de miniaturas del grupo (Héroes siempre 1) */
  cantidad: number;
  /** Equipo comprado POR miniatura: nombre -> cantidad */
  equipo: Record<string, number>;
  mutaciones: string[];
  // --- Campaña ---
  /** Experiencia actual (si falta, la inicial del tipo) */
  exp?: number;
  /** Experiencia a partir de la cual cuentan los desarrollos (la inicial, o la que tenía al ascender) */
  expBase?: number;
  /** Incrementos de atributos ganados con la experiencia */
  avances?: Partial<Record<Atributo, number>>;
  habilidades?: string[];
  hechizos?: string[];
  lesiones?: string[];
  /** Objetos conseguidos en la campaña que no están en su lista */
  otros?: string[];
  notas?: string;
  muerto?: boolean;
  /** Espada de Alquiler: armas elegidas (Ogro, Matatrolls) */
  eleccion?: string;
  /** Secuaz ascendido a Héroe («El chaval tiene talento») */
  promovido?: boolean;
  /** Listas de habilidades elegidas por un Secuaz ascendido */
  listasHab?: string[];
}

export interface PartidaM {
  id: string;
  fecha: string;
  rival: string;
  escenario: string;
  resultado: 'victoria' | 'derrota' | 'empate';
  notas: string;
}

export interface CampanaM {
  tesoro: number;
  piedra: number;
  partidas: PartidaM[];
  /** Equipo guardado en el almacén de la banda */
  almacen: string[];
  inicio: number;
}

export interface ListaMordheim {
  juego: 'mordheim';
  id: string;
  nombre: string;
  banda: string;
  /** Coronas de oro para reclutar (500 en campaña) */
  oro: number;
  guerreros: GuerreroM[];
  /** Presente cuando la banda está en campaña */
  campana?: CampanaM;
  actualizada: number;
}
