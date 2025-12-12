export enum ElementCategory {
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
  INFINITY = 'Infinito'
}

export interface GameElement {
  id: string;
  name: string;
  emoji: string;
  category: ElementCategory;
  tier: number;
  description?: string;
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

// Simplified status: Just Pending (active) or Completed (momentary, usually removed immediately)
export type OrderStatus = 'PENDING';

export interface ShippingOrder {
  id: string;
  itemId: string;
  npcName: string;
  rewardPD: number;
  status: OrderStatus;
  
  // Expiration Fields
  expiresAt: number; // Timestamp when the order disappears if not accepted
  initialDuration: number; // Total time available (for progress bar)
}

export interface PlayerProgress {
  userId: string;
  level: number;
  currentPD: number;
  totalPD: number;
  knownRecipes: string[]; 
  workspace: (string | null)[];
  dailyUsage: Record<string, number>;
  lastReset: number;
  tutorialStep: number; 
  theme: ThemeId;
  activeOrders: ShippingOrder[]; // Logística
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
  level: number;
}