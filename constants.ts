import { GameElement, ElementCategory, Recipe, ThemeId, ThemeColors } from './types';

export const LEVELS = {
  MAX_LEVEL: 50,
  // PD is now calculated dynamically in gameLogic.ts
};

export const CD_CONFIG = {
  BASE_SECONDS: 5,
  INCREMENT_PER_CYCLE: 2, // Increases by 2s every 5 uses
  USES_PER_CYCLE: 5
};

export const THEMES: Record<ThemeId, ThemeColors> = {
  default: {
    bg: 'bg-sky-50', // Azul Celeste Claro
    text: 'text-slate-700',
    accent: 'bg-sky-400 border-sky-600',
    sidebar: 'bg-white',
    card: 'bg-white',
    border: 'border-sky-200', // Bordas em azul suave
    slot: 'bg-sky-100', // Slots com fundo azulado
  },
  dark: {
    bg: 'bg-slate-900', // Azul escuro profundo
    text: 'text-white', // Contraste branco
    accent: 'bg-blue-600 border-blue-400', // Azul vibrante
    sidebar: 'bg-slate-800',
    card: 'bg-slate-800',
    border: 'border-slate-600',
    slot: 'bg-slate-700',
  },
  nature: {
    bg: 'bg-green-50', // Verde bem claro
    text: 'text-green-900', // Verde escuro para texto
    accent: 'bg-emerald-500 border-emerald-700',
    sidebar: 'bg-white',
    card: 'bg-white',
    border: 'border-green-300', // Bordas esverdeadas
    slot: 'bg-green-100',
  },
  retro: {
    bg: 'bg-yellow-100',
    text: 'text-black',
    accent: 'bg-red-500 border-black',
    sidebar: 'bg-white',
    card: 'bg-white',
    border: 'border-black',
    slot: 'bg-white',
  },
  candy: {
    bg: 'bg-pink-50', // Rosa claro
    text: 'text-slate-700', // Cinza escuro para contraste
    accent: 'bg-pink-400 border-pink-600',
    sidebar: 'bg-white',
    card: 'bg-white',
    border: 'border-slate-300', // Borda cinza para contraste com o rosa
    slot: 'bg-pink-100',
  }
};

export const TUTORIAL_STEPS = {
  1: { text: "Nível 1: Apenas Água! Arraste para o Slot 1.", targetSlot: 0, targetElement: 'water' },
  2: { text: "Arraste outra Água para o Slot 2.", targetSlot: 1, targetElement: 'water' },
  3: { text: "Combine para criar Poça e ganhar XP!", targetSlot: 0, sourceSlot: 1 },
  99: { text: "Suba de nível para liberar Fogo, Terra, Ar e mais Slots!", targetSlot: null }
};

// --- ELEMENTS ---
export const ELEMENTS: Record<string, GameElement> = {
  // Level 1: Base
  'water': { id: 'water', name: 'Água', emoji: '💧', category: ElementCategory.BASE, tier: 1 },
  'earth': { id: 'earth', name: 'Terra', emoji: '🥔', category: ElementCategory.BASE, tier: 1 },
  'fire': { id: 'fire', name: 'Fogo', emoji: '🔥', category: ElementCategory.BASE, tier: 1 },
  'air': { id: 'air', name: 'Ar', emoji: '💨', category: ElementCategory.BASE, tier: 1 },
  'light': { id: 'light', name: 'Luz', emoji: '☀️', category: ElementCategory.BASE, tier: 1 },
  'darkness': { id: 'darkness', name: 'Escuridão', emoji: '🌑', category: ElementCategory.BASE, tier: 1 },

  // Level 2: Manifestação Inicial
  'puddle': { id: 'puddle', name: 'Poça', emoji: '💫', category: ElementCategory.CONCENTRATED, tier: 2 },
  'stone': { id: 'stone', name: 'Pedra', emoji: '🧱', category: ElementCategory.CONCENTRATED, tier: 2 },
  'heat': { id: 'heat', name: 'Calor', emoji: '♨️', category: ElementCategory.CONCENTRATED, tier: 2 },
  'wind': { id: 'wind', name: 'Vento', emoji: '🌫', category: ElementCategory.CONCENTRATED, tier: 2 },
  'shine': { id: 'shine', name: 'Brilho', emoji: '✨', category: ElementCategory.CONCENTRATED, tier: 2 },
  'gloom': { id: 'gloom', name: 'Penumbra', emoji: '🌘', category: ElementCategory.CONCENTRATED, tier: 2 },

  // Level 3: Fenômenos Naturais
  'lake': { id: 'lake', name: 'Lago', emoji: '🏞', category: ElementCategory.FLUX, tier: 3 },
  'rock': { id: 'rock', name: 'Rocha', emoji: '🗻', category: ElementCategory.MASS, tier: 3 },
  'flame': { id: 'flame', name: 'Chama', emoji: '🧨', category: ElementCategory.INTENSITY, tier: 3 },
  'whirlwind': { id: 'whirlwind', name: 'Redemoinho', emoji: '🌪️', category: ElementCategory.FORCE, tier: 3 },
  'light_ray': { id: 'light_ray', name: 'Raio Luminoso', emoji: '🔆', category: ElementCategory.PRECISION, tier: 3 },
  'dense_shadow': { id: 'dense_shadow', name: 'Sombra Densa', emoji: '⚫', category: ElementCategory.NULLITY, tier: 3 },

  // Level 4: Grandes Formações
  'ocean': { id: 'ocean', name: 'Oceano', emoji: '🌊', category: ElementCategory.VOLUME, tier: 4 },
  'mountain': { id: 'mountain', name: 'Montanha', emoji: '🏔️', category: ElementCategory.STRUCTURE, tier: 4 },
  'thermal_energy': { id: 'thermal_energy', name: 'Energia Térmica', emoji: '🌡', category: ElementCategory.ENERGY, tier: 4 },
  'hurricane': { id: 'hurricane', name: 'Furacão', emoji: '🌀', category: ElementCategory.FORCE, tier: 4 },
  'light_beam': { id: 'light_beam', name: 'Feixe de Luz', emoji: '📡', category: ElementCategory.PROPAGATION, tier: 4 },
  'vacuum': { id: 'vacuum', name: 'Vácuo', emoji: '🕳️', category: ElementCategory.GRAVITY, tier: 4 },

  // Level 5: Vida e Matéria Avançada
  'primordial_life': { id: 'primordial_life', name: 'Vida Primordial', emoji: '🧫', category: ElementCategory.GENETICS, tier: 5 },
  'crystal': { id: 'crystal', name: 'Cristal', emoji: '🔮', category: ElementCategory.MATERIAL, tier: 5 },
  'electricity': { id: 'electricity', name: 'Eletricidade', emoji: '⚡', category: ElementCategory.ENERGY, tier: 5 },
  'wave': { id: 'wave', name: 'Onda', emoji: '〰️', category: ElementCategory.PROPAGATION, tier: 5 },
  'prism': { id: 'prism', name: 'Prisma', emoji: '💎', category: ElementCategory.REFRACTION, tier: 5 },
  'black_hole': { id: 'black_hole', name: 'Buraco Negro', emoji: '🌌', category: ElementCategory.GRAVITY, tier: 5 },

  // Level 6: Ciência, Informação e Sistemas
  'dna': { id: 'dna', name: 'DNA', emoji: '🧬', category: ElementCategory.GENETICS, tier: 6 },
  'crystal_core': { id: 'crystal_core', name: 'Núcleo Energético', emoji: '🏮', category: ElementCategory.PROCESSING, tier: 6 },
  'circuit': { id: 'circuit', name: 'Circuito', emoji: '💡', category: ElementCategory.METHOD, tier: 6 },
  'signal': { id: 'signal', name: 'Sinal', emoji: '📶', category: ElementCategory.INTERFACE, tier: 6 },
  'screen': { id: 'screen', name: 'Tela', emoji: '🖥️', category: ElementCategory.INTERFACE, tier: 6 },
  'quantum_logic': { id: 'quantum_logic', name: 'Lógica Quântica', emoji: '🧠', category: ElementCategory.METAPHYSICS, tier: 6 },

  // Level 7: Tecnologia Avançada
  'consciousness': { id: 'consciousness', name: 'Consciência', emoji: '👁️', category: ElementCategory.PHILOSOPHY, tier: 7 },
  'quantum_core': { id: 'quantum_core', name: 'Reator Quântico', emoji: '⚛️', category: ElementCategory.ENERGY, tier: 7 },
  'chip': { id: 'chip', name: 'Chip', emoji: '💾', category: ElementCategory.COMPUTING, tier: 7 },
  'network': { id: 'network', name: 'Rede', emoji: '🌐', category: ElementCategory.CONNECTION, tier: 7 },
  'graphics_engine': { id: 'graphics_engine', name: 'Motor Gráfico', emoji: '🎨', category: ElementCategory.SOFTWARE, tier: 7 },
  'simple_ai': { id: 'simple_ai', name: 'IA', emoji: '🤖', category: ElementCategory.INTELLIGENCE, tier: 7 },

  // Level 8: Final (Criação e Realidade Virtual)
  'npc': { id: 'npc', name: 'NPC', emoji: '🚶', category: ElementCategory.INTERACTION, tier: 8 },
  'game_engine': { id: 'game_engine', name: 'Motor do Jogo', emoji: '🎮', category: ElementCategory.SOFTWARE, tier: 8 },
  'neural_net': { id: 'neural_net', name: 'Rede Neural', emoji: '🕸️', category: ElementCategory.LEARNING, tier: 8 },
  'virtual_world': { id: 'virtual_world', name: 'Mundo Virtual', emoji: '🖼', category: ElementCategory.SIMULATION, tier: 8 },
  'simulated_reality': { id: 'simulated_reality', name: 'Realidade Simulada', emoji: '🕶️', category: ElementCategory.VICTORY, tier: 8 },
  'multiverse': { id: 'multiverse', name: 'Multiverso', emoji: '♻', category: ElementCategory.INFINITY, tier: 8 },
};


// --- RECIPES ---
export const RECIPES: Recipe[] = [
  // L1 -> L2
  { inputs: ['water', 'water'], output: 'puddle' },
  { inputs: ['earth', 'earth'], output: 'stone' },
  { inputs: ['fire', 'fire'], output: 'heat' },
  { inputs: ['air', 'air'], output: 'wind' },
  { inputs: ['light', 'light'], output: 'shine' },
  { inputs: ['darkness', 'darkness'], output: 'gloom' },

  // L2 -> L3
  { inputs: ['puddle', 'puddle'], output: 'lake' },
  { inputs: ['stone', 'stone'], output: 'rock' },
  { inputs: ['heat', 'heat'], output: 'flame' },
  { inputs: ['wind', 'wind'], output: 'whirlwind' },
  { inputs: ['shine', 'shine'], output: 'light_ray' },
  { inputs: ['gloom', 'gloom'], output: 'dense_shadow' },

  // L3 -> L4
  { inputs: ['lake', 'lake'], output: 'ocean' },
  { inputs: ['rock', 'rock'], output: 'mountain' },
  { inputs: ['flame', 'flame'], output: 'thermal_energy' },
  { inputs: ['whirlwind', 'whirlwind'], output: 'hurricane' },
  { inputs: ['light_ray', 'light_ray'], output: 'light_beam' },
  { inputs: ['dense_shadow', 'dense_shadow'], output: 'vacuum' },

  // L4 -> L5
  { inputs: ['ocean', 'ocean'], output: 'primordial_life' },
  { inputs: ['mountain', 'mountain'], output: 'crystal' },
  { inputs: ['thermal_energy', 'thermal_energy'], output: 'electricity' },
  { inputs: ['hurricane', 'hurricane'], output: 'wave' },
  { inputs: ['light_beam', 'light_beam'], output: 'prism' },
  { inputs: ['vacuum', 'vacuum'], output: 'black_hole' },

  // L5 -> L6
  { inputs: ['primordial_life', 'primordial_life'], output: 'dna' },
  { inputs: ['crystal', 'crystal'], output: 'crystal_core' },
  { inputs: ['electricity', 'electricity'], output: 'circuit' },
  { inputs: ['wave', 'wave'], output: 'signal' },
  { inputs: ['prism', 'prism'], output: 'screen' },
  { inputs: ['black_hole', 'black_hole'], output: 'quantum_logic' },

  // L6 -> L7
  { inputs: ['dna', 'dna'], output: 'consciousness' },
  { inputs: ['crystal_core', 'crystal_core'], output: 'quantum_core' },
  { inputs: ['circuit', 'circuit'], output: 'chip' },
  { inputs: ['signal', 'signal'], output: 'network' },
  { inputs: ['screen', 'screen'], output: 'graphics_engine' },
  { inputs: ['quantum_logic', 'quantum_logic'], output: 'simple_ai' },

  // L7 -> L8
  { inputs: ['consciousness', 'consciousness'], output: 'npc' },
  { inputs: ['quantum_core', 'quantum_core'], output: 'game_engine' },
  { inputs: ['chip', 'chip'], output: 'neural_net' },
  { inputs: ['network', 'network'], output: 'virtual_world' },
  { inputs: ['graphics_engine', 'graphics_engine'], output: 'simulated_reality' },
  { inputs: ['simple_ai', 'simple_ai'], output: 'multiverse' },
];
