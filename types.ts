
export type ZoneId = 'lab' | 'zoo' | 'restaurant' | 'school';

export enum ElementCategory {
  // LAB (Original)
  BASE = 'Base',
  CONCENTRATED = 'Concentração',
  FLUX = 'Fluxo',
  STABILITY = 'Estabilidade',
  MASS = 'Massa',
  PURITY = 'Pureza',
  INTENSITY = 'Intensidade',
  REACTION = 'Reação',
  FORCE = 'Força',
  ABSENCE = 'Ausência',
  VOLUME = 'Volume',
  CORROSIVE = 'Corrosivo',
  STRUCTURE = 'Estrutura',
  DENSITY = 'Densidade',
  ENERGY = 'Energia',
  LIGHT = 'Iluminação',
  PROPAGATION = 'Propagação',
  CONNECTION = 'Conexão',
  BIOLOGY = 'Biologia',
  STORAGE = 'Armazenamento',
  GENETICS = 'Genética',
  PROCESSING = 'Processamento',
  METHOD = 'Método',
  COMPUTING = 'Computação',
  INTERFACE = 'Interface',
  INFO = 'Informação',
  METAPHYSICS = 'Metafísica',
  ROBOTICS = 'Robótica',
  MACHINE = 'Máquina',
  PROGRAMMING = 'Programação',
  PHILOSOPHY = 'Filosofia',
  INTELLIGENCE = 'Inteligência',
  SOFTWARE = 'Software',
  MECHANIC = 'Mecânica',
  INTERACTION = 'Interação',
  FINISH = 'Finalização',
  VICTORY = 'Vitória',
  CROSS = 'Híbrido',
  PRECISION = 'Precisão',
  NULLITY = 'Nulidade',
  GRAVITY = 'Gravidade',
  MATERIAL = 'Material',
  REFRACTION = 'Refração',
  LEARNING = 'Aprendizado',
  SIMULATION = 'Simulação',
  INFINITY = 'Infinito',

  // ZOO
  AQUATIC = 'Aquáticos',
  REPTILE = 'Répteis',
  BIRD = 'Aves',
  RODENT = 'Roedores',
  QUADRUPED = 'Quadrúpedes',
  WILD = 'Silvestres',

  // RESTAURANT
  SWEET = 'Doces',
  FRUIT = 'Frutas',
  VEGETABLE = 'Vegetais',
  PREPARED = 'Pratos',
  DRINK = 'Bebidas',
  INDUSTRIAL = 'Industrial',

  // SCHOOL
  MUSIC = 'Música',
  TECH = 'Tecnologia',
  OFFICE = 'Escritório',
  TOOL = 'Ferramentas',
  OBJECT = 'Objetos',
  FURNITURE = 'Mobília'
}

export interface GameElement {
  id: string;
  name: string;
  emoji: string;
  category: ElementCategory;
  tier: number;
  description?: string;
  zone: ZoneId;
}

export interface Recipe {
  inputs: string[]; // Array of Element IDs
  output: string; // Element ID
  condition?: string; // ID of an element required to be DISCOVERED to use this recipe
}

export type ThemeId = 'default' | 'dark' | 'nature' | 'retro' | 'candy';

export interface ThemeColors {
  bg: string;
  text: string;
  accent: string;
  sidebar: string;
  card: string;
  border: string;
  slot: string;
}

export type OrderStatus = 'PENDING';

export interface ShippingOrder {
  id: string;
  itemId: string;
  rewardPD: number;
  status: OrderStatus;
  timeLeft: number; // Changed from expiresAt (absolute) to timeLeft (relative ms)
  initialDuration: number; 
}

// New: Individual Zone Progress State
export interface ZoneProgress {
  level: number;
  currentPD: number;
  totalPD: number;
  knownRecipes: string[];
  workspace: (string | null)[];
  activeOrders: ShippingOrder[];
  nextOrderAt: number; // Timestamp for next order spawn
}

// Updated: Global Player State containing map of Zones
export interface PlayerProgress {
  userId: string;
  // Global settings
  dailyUsage: Record<string, number>;
  lastReset: number;
  tutorialStep: number; 
  theme: ThemeId;
  
  // Economy / Lives
  lives: number; 
  nextLifeRegenAt: number; // Timestamp

  // Weekly Ranking
  weeklyPD: number;
  lastWeekId: string; // e.g. "2023-W45"

  // Per-Zone State
  zones: Record<ZoneId, ZoneProgress>;
}

export interface DragData {
  id: string;
  sourceType: 'SIDEBAR' | 'WORKSPACE';
  sourceIndex?: number;
}

export interface CooldownState {
  [elementId: string]: number;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  total_pd: number;
  weekly_pd: number;
  level: number;
}
