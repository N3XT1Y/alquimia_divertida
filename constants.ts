
import { GameElement, ElementCategory, Recipe, ThemeId, ThemeColors, ZoneId, PlayerProgress, ZoneProgress } from './types';

export const LEVELS = {
  MAX_LEVEL: 50,
};

export const CD_CONFIG = {
  BASE_SECONDS: 5,
  INCREMENT_PER_CYCLE: 2, 
  USES_PER_CYCLE: 5
};

export const THEMES: Record<ThemeId, ThemeColors> = {
  default: {
    bg: 'bg-sky-50', text: 'text-slate-700', accent: 'bg-sky-400 border-sky-600',
    sidebar: 'bg-white', card: 'bg-white', border: 'border-sky-200', slot: 'bg-sky-100',
  },
  dark: {
    bg: 'bg-slate-900', text: 'text-white', accent: 'bg-blue-600 border-blue-400',
    sidebar: 'bg-slate-800', card: 'bg-slate-800', border: 'border-slate-600', slot: 'bg-slate-700',
  },
  nature: {
    bg: 'bg-green-50', text: 'text-green-900', accent: 'bg-emerald-500 border-emerald-700',
    sidebar: 'bg-white', card: 'bg-white', border: 'border-green-300', slot: 'bg-green-100',
  },
  retro: {
    bg: 'bg-yellow-100', text: 'text-black', accent: 'bg-red-500 border-black',
    sidebar: 'bg-white', card: 'bg-white', border: 'border-black', slot: 'bg-white',
  },
  candy: {
    bg: 'bg-pink-50', text: 'text-slate-700', accent: 'bg-pink-400 border-pink-600',
    sidebar: 'bg-white', card: 'bg-white', border: 'border-slate-300', slot: 'bg-pink-100',
  }
};

export const TUTORIAL_STEPS = {
  1: { text: "Bem-vindo! Selecione o Laboratório para começar.", targetSlot: null, targetElement: null },
  2: { text: "Arraste Água para o Slot 1.", targetSlot: 0, targetElement: 'water' },
  3: { text: "Arraste outra Água para o Slot 2.", targetSlot: 1, targetElement: 'water' },
  4: { text: "Combine para criar Poça!", targetSlot: 0, sourceSlot: 1 },
  99: { text: "Explore outras zonas no menu principal!", targetSlot: null }
};

// --- INITIAL STATE HELPER ---
const createEmptyZoneState = (): ZoneProgress => ({
  level: 1,
  currentPD: 0,
  totalPD: 0,
  knownRecipes: [],
  workspace: Array(4).fill(null),
  activeOrders: [],
  nextOrderAt: 0
});

export const INITIAL_STATE: PlayerProgress = {
  userId: 'Visitante',
  dailyUsage: {},
  lastReset: Date.now(),
  tutorialStep: 1, 
  theme: 'default',
  lives: 5,
  nextLifeRegenAt: 0,
  weeklyPD: 0,
  lastWeekId: '',
  zones: {
    lab: createEmptyZoneState(),
    zoo: createEmptyZoneState(),
    restaurant: createEmptyZoneState(),
    school: createEmptyZoneState()
  }
};

// --- DATA GENERATION HELPERS ---

const generateZoneData = (zone: ZoneId, categories: { cat: ElementCategory, items: {n: string, e: string}[] }[]) => {
  const elements: Record<string, GameElement> = {};
  const recipes: Recipe[] = [];
  const lineages: Record<string, string[]> = {};

  categories.forEach(c => {
    const { cat, items } = c;
    const lineageIds: string[] = [];

    items.forEach((item, index) => {
      const safeId = `${zone}_${cat.toLowerCase().substring(0,3)}_${index}`;
      
      elements[safeId] = {
        id: safeId,
        name: item.n,
        emoji: item.e,
        category: cat,
        tier: index + 1,
        zone: zone
      };
      
      lineageIds.push(safeId);

      if (index > 0) {
        const prevId = lineageIds[index - 1];
        recipes.push({
          inputs: [prevId, prevId],
          output: safeId
        });
      }
    });

    if (lineageIds.length > 0) {
      lineages[lineageIds[0]] = lineageIds;
    }
  });

  return { elements, recipes, lineages };
};

// --- RAW DATA DEFINITIONS ---

const ZOO_RAW = [
  { cat: ElementCategory.AQUATIC, items: [
    {n:'Camarão',e:'🦐'}, {n:'Caranguejo',e:'🦀'}, {n:'Lagosta',e:'🦞'}, {n:'Peixe',e:'🐠'}, {n:'Lula',e:'🦑'}, {n:'Golfinho',e:'🐬'}, {n:'Tubarão',e:'🦈'}, {n:'Baleia',e:'🐳'}
  ]},
  { cat: ElementCategory.REPTILE, items: [
    {n:'Sapo',e:'🐸'}, {n:'Lagarto',e:'🦎'}, {n:'Cobra',e:'🐍'}, {n:'Tartaruga',e:'🐢'}, {n:'Jacaré',e:'🐊'}, {n:'T-Rex',e:'🦖'}, {n:'Brontossauro',e:'🦕'}, {n:'Dragão',e:'🐉'}
  ]},
  { cat: ElementCategory.BIRD, items: [
    {n:'Pintinho',e:'🐥'}, {n:'Papagaio',e:'🦜'}, {n:'Pato',e:'🦆'}, {n:'Águia',e:'🦅'}, {n:'Pinguim',e:'🐧'}, {n:'Peru',e:'🦃'}, {n:'Pavão',e:'🦚'}, {n:'Flamingo',e:'🦩'}
  ]},
  { cat: ElementCategory.RODENT, items: [
    {n:'Ouriço',e:'🦔'}, {n:'Rato',e:'🐁'}, {n:'Esquilo',e:'🐿'}, {n:'Coelho',e:'🐇'}, {n:'Guaxinim',e:'🦝'}, {n:'Gambá',e:'🦨'}, {n:'Lontra',e:'🦦'}, {n:'Coala',e:'🐨'}
  ]},
  { cat: ElementCategory.QUADRUPED, items: [
    {n:'Gato',e:'🐈'}, {n:'Cachorro',e:'🐕'}, {n:'Porco',e:'🐖'}, {n:'Cavalo',e:'🐎'}, {n:'Touro',e:'🐂'}, {n:'Camelo',e:'🐫'}, {n:'Búfalo',e:'🐃'}, {n:'Rinoceronte',e:'🦏'}
  ]},
  { cat: ElementCategory.WILD, items: [
    {n:'Macaco',e:'🐒'}, {n:'Leopardo',e:'🐆'}, {n:'Canguru',e:'🦘'}, {n:'Zebra',e:'🦓'}, {n:'Hipopótamo',e:'🦛'}, {n:'Gorila',e:'🦍'}, {n:'Girafa',e:'🦒'}, {n:'Elefante',e:'🐘'}
  ]}
];

const RESTAURANT_RAW = [
  { cat: ElementCategory.SWEET, items: [
    {n:'Doce',e:'🍬'}, {n:'Pirulito',e:'🍭'}, {n:'Rosquinha',e:'🍩'}, {n:'Sorvete',e:'🍦'}, {n:'Chocolate',e:'🍫'}, {n:'Cupcake',e:'🧁'}, {n:'Torta',e:'🥧'}, {n:'Bolo',e:'🎂'}
  ]},
  { cat: ElementCategory.FRUIT, items: [
    {n:'Cereja',e:'🍒'}, {n:'Uva',e:'🍇'}, {n:'Morango',e:'🍓'}, {n:'Banana',e:'🍌'}, {n:'Maçã',e:'🍎'}, {n:'Manga',e:'🥭'}, {n:'Abacaxi',e:'🍍'}, {n:'Melancia',e:'🍉'}
  ]},
  { cat: ElementCategory.VEGETABLE, items: [
    {n:'Amendoim',e:'🥜'}, {n:'Alho',e:'🧄'}, {n:'Pimenta',e:'🌶'}, {n:'Brócolis',e:'🥦'}, {n:'Cenoura',e:'🥕'}, {n:'Berinjela',e:'🍆'}, {n:'Abacate',e:'🥑'}, {n:'Milho',e:'🌽'}
  ]},
  { cat: ElementCategory.PREPARED, items: [
    {n:'Pão',e:'🍞'}, {n:'Baguete',e:'🥖'}, {n:'Sanduíche',e:'🥪'}, {n:'Taco',e:'🌮'}, {n:'Cachorro Quente',e:'🌭'}, {n:'Panquecas',e:'🥞'}, {n:'Pizza',e:'🍕'}, {n:'Hambúrguer',e:'🍔'}
  ]},
  { cat: ElementCategory.DRINK, items: [
    {n:'Água',e:'🥛'}, {n:'Café',e:'☕'}, {n:'Chá',e:'🍵'}, {n:'Suco',e:'🧃'}, {n:'Drink',e:'🍹'}, {n:'Vinho',e:'🍷'}, {n:'Água de Coco',e:'🧉'}, {n:'Champanhe',e:'🍾'}
  ]},
  { cat: ElementCategory.INDUSTRIAL, items: [
    {n:'Biscoito',e:'🥠'}, {n:'Queijo',e:'🧀'}, {n:'Manteiga',e:'🧈'}, {n:'Waffle',e:'🧇'}, {n:'Miojo',e:'🍝'}, {n:'Batata Frita',e:'🍟'}, {n:'Pipoca',e:'🍿'}, {n:'Sushi',e:'🍱'}
  ]}
];

const SCHOOL_RAW = [
  { cat: ElementCategory.MUSIC, items: [
    {n:'Sino',e:'🔔'}, {n:'Microfone',e:'🎤'}, {n:'Fone',e:'🎧'}, {n:'Trombeta',e:'🎺'}, {n:'Violino',e:'🎻'}, {n:'Guitarra',e:'🎸'}, {n:'Tambor',e:'🥁'}, {n:'Teclado',e:'🎹'}
  ]},
  { cat: ElementCategory.TECH, items: [
    {n:'Telefone',e:'📞'}, {n:'Telefone Fixo',e:'☎'}, {n:'Smartphone',e:'📱'}, {n:'Teclado',e:'⌨'}, {n:'Notebook',e:'💻'}, {n:'Computador',e:'🖥'}, {n:'Impressora',e:'🖨'}, {n:'Televisão',e:'📺'}
  ]},
  { cat: ElementCategory.OFFICE, items: [
    {n:'Lápis',e:'✏'}, {n:'Carta',e:'✉'}, {n:'Caderno',e:'📕'}, {n:'Prancheta',e:'📋'}, {n:'Livros',e:'📚'}, {n:'Jornal',e:'📰'}, {n:'Pastas',e:'🗂'}, {n:'Caixa',e:'📦'}
  ]},
  { cat: ElementCategory.TOOL, items: [
    {n:'Parafuso',e:'🔩'}, {n:'Ímã',e:'🧲'}, {n:'Engrenagem',e:'⚙'}, {n:'Chave de Boca',e:'🔧'}, {n:'Martelo',e:'🔨'}, {n:'Machado',e:'🪓'}, {n:'Corrente',e:'⛓'}, {n:'Caixa de Ferramentas',e:'🧰'}
  ]},
  { cat: ElementCategory.OBJECT, items: [
    {n:'Alfinete',e:'📌'}, {n:'Clipe',e:'📎'}, {n:'Chave',e:'🔑'}, {n:'Lupa',e:'🔍'}, {n:'Tesoura',e:'✂'}, {n:'Régua',e:'📏'}, {n:'Ábaco',e:'🧮'}, {n:'Balança',e:'⚖'}
  ]},
  { cat: ElementCategory.FURNITURE, items: [
    {n:'Vassoura',e:'🧹'}, {n:'Cesta',e:'🧺'}, {n:'Cadeira',e:'🪑'}, {n:'Porta',e:'🚪'}, {n:'Armário',e:'🗄'}, {n:'Sofá',e:'🛋'}, {n:'Cama',e:'🛏'}, {n:'Banheira',e:'🛁'}
  ]}
];

const LAB_ELEMENTS_RAW: Record<string, GameElement> = {
  // ... (Previous ELEMENTS object content, mapped to zone: 'lab')
  'water': { id: 'water', name: 'Água', emoji: '💧', category: ElementCategory.BASE, tier: 1, zone: 'lab' },
  'earth': { id: 'earth', name: 'Terra', emoji: '🥔', category: ElementCategory.BASE, tier: 1, zone: 'lab' },
  'fire': { id: 'fire', name: 'Fogo', emoji: '🔥', category: ElementCategory.BASE, tier: 1, zone: 'lab' },
  'air': { id: 'air', name: 'Ar', emoji: '💨', category: ElementCategory.BASE, tier: 1, zone: 'lab' },
  'light': { id: 'light', name: 'Luz', emoji: '☀️', category: ElementCategory.BASE, tier: 1, zone: 'lab' },
  'darkness': { id: 'darkness', name: 'Escuridão', emoji: '🌑', category: ElementCategory.BASE, tier: 1, zone: 'lab' },
  // ... Truncated for brevity, assuming we import or redefine all original elements with zone: 'lab'
  'puddle': { id: 'puddle', name: 'Poça', emoji: '💫', category: ElementCategory.CONCENTRATED, tier: 2, zone: 'lab' },
  'stone': { id: 'stone', name: 'Pedra', emoji: '🧱', category: ElementCategory.CONCENTRATED, tier: 2, zone: 'lab' },
  'heat': { id: 'heat', name: 'Calor', emoji: '♨️', category: ElementCategory.CONCENTRATED, tier: 2, zone: 'lab' },
  'wind': { id: 'wind', name: 'Vento', emoji: '🌫', category: ElementCategory.CONCENTRATED, tier: 2, zone: 'lab' },
  'shine': { id: 'shine', name: 'Brilho', emoji: '✨', category: ElementCategory.CONCENTRATED, tier: 2, zone: 'lab' },
  'gloom': { id: 'gloom', name: 'Penumbra', emoji: '🌘', category: ElementCategory.CONCENTRATED, tier: 2, zone: 'lab' },
  
  // Adding just enough for the 'tree' to work in Lab based on original code
  'lake': { id: 'lake', name: 'Lago', emoji: '🏞', category: ElementCategory.FLUX, tier: 3, zone: 'lab' },
  'rock': { id: 'rock', name: 'Rocha', emoji: '🗻', category: ElementCategory.MASS, tier: 3, zone: 'lab' },
  'flame': { id: 'flame', name: 'Chama', emoji: '🧨', category: ElementCategory.INTENSITY, tier: 3, zone: 'lab' },
  'whirlwind': { id: 'whirlwind', name: 'Redemoinho', emoji: '🌪️', category: ElementCategory.FORCE, tier: 3, zone: 'lab' },
  'light_ray': { id: 'light_ray', name: 'Raio Luminoso', emoji: '🔆', category: ElementCategory.PRECISION, tier: 3, zone: 'lab' },
  'dense_shadow': { id: 'dense_shadow', name: 'Sombra Densa', emoji: '⚫', category: ElementCategory.NULLITY, tier: 3, zone: 'lab' },

  'ocean': { id: 'ocean', name: 'Oceano', emoji: '🌊', category: ElementCategory.VOLUME, tier: 4, zone: 'lab' },
  'mountain': { id: 'mountain', name: 'Montanha', emoji: '🏔️', category: ElementCategory.STRUCTURE, tier: 4, zone: 'lab' },
  'thermal_energy': { id: 'thermal_energy', name: 'Energia Térmica', emoji: '🌡', category: ElementCategory.ENERGY, tier: 4, zone: 'lab' },
  'hurricane': { id: 'hurricane', name: 'Furacão', emoji: '🌀', category: ElementCategory.FORCE, tier: 4, zone: 'lab' },
  'light_beam': { id: 'light_beam', name: 'Feixe de Luz', emoji: '📡', category: ElementCategory.PROPAGATION, tier: 4, zone: 'lab' },
  'vacuum': { id: 'vacuum', name: 'Vácuo', emoji: '🕳️', category: ElementCategory.GRAVITY, tier: 4, zone: 'lab' },

  'primordial_life': { id: 'primordial_life', name: 'Vida Primordial', emoji: '🧫', category: ElementCategory.GENETICS, tier: 5, zone: 'lab' },
  'crystal': { id: 'crystal', name: 'Cristal', emoji: '🔮', category: ElementCategory.MATERIAL, tier: 5, zone: 'lab' },
  'electricity': { id: 'electricity', name: 'Eletricidade', emoji: '⚡', category: ElementCategory.ENERGY, tier: 5, zone: 'lab' },
  'wave': { id: 'wave', name: 'Onda', emoji: '〰️', category: ElementCategory.PROPAGATION, tier: 5, zone: 'lab' },
  'prism': { id: 'prism', name: 'Prisma', emoji: '💎', category: ElementCategory.REFRACTION, tier: 5, zone: 'lab' },
  'black_hole': { id: 'black_hole', name: 'Buraco Negro', emoji: '🌌', category: ElementCategory.GRAVITY, tier: 5, zone: 'lab' },

  'dna': { id: 'dna', name: 'DNA', emoji: '🧬', category: ElementCategory.GENETICS, tier: 6, zone: 'lab' },
  'crystal_core': { id: 'crystal_core', name: 'Núcleo Energético', emoji: '🏮', category: ElementCategory.PROCESSING, tier: 6, zone: 'lab' },
  'circuit': { id: 'circuit', name: 'Circuito', emoji: '💡', category: ElementCategory.METHOD, tier: 6, zone: 'lab' },
  'signal': { id: 'signal', name: 'Sinal', emoji: '📶', category: ElementCategory.INTERFACE, tier: 6, zone: 'lab' },
  'screen': { id: 'screen', name: 'Tela', emoji: '🖥️', category: ElementCategory.INTERFACE, tier: 6, zone: 'lab' },
  'quantum_logic': { id: 'quantum_logic', name: 'Lógica Quântica', emoji: '🧠', category: ElementCategory.METAPHYSICS, tier: 6, zone: 'lab' },

  'consciousness': { id: 'consciousness', name: 'Consciência', emoji: '👁️', category: ElementCategory.PHILOSOPHY, tier: 7, zone: 'lab' },
  'quantum_core': { id: 'quantum_core', name: 'Reator Quântico', emoji: '⚛️', category: ElementCategory.ENERGY, tier: 7, zone: 'lab' },
  'chip': { id: 'chip', name: 'Chip', emoji: '💾', category: ElementCategory.COMPUTING, tier: 7, zone: 'lab' },
  'network': { id: 'network', name: 'Rede', emoji: '🌐', category: ElementCategory.CONNECTION, tier: 7, zone: 'lab' },
  'graphics_engine': { id: 'graphics_engine', name: 'Motor Gráfico', emoji: '🎨', category: ElementCategory.SOFTWARE, tier: 7, zone: 'lab' },
  'simple_ai': { id: 'simple_ai', name: 'IA', emoji: '🤖', category: ElementCategory.INTELLIGENCE, tier: 7, zone: 'lab' },

  'npc': { id: 'npc', name: 'NPC', emoji: '🚶', category: ElementCategory.INTERACTION, tier: 8, zone: 'lab' },
  'game_engine': { id: 'game_engine', name: 'Motor do Jogo', emoji: '🎮', category: ElementCategory.SOFTWARE, tier: 8, zone: 'lab' },
  'neural_net': { id: 'neural_net', name: 'Rede Neural', emoji: '🕸️', category: ElementCategory.LEARNING, tier: 8, zone: 'lab' },
  'virtual_world': { id: 'virtual_world', name: 'Mundo Virtual', emoji: '🖼', category: ElementCategory.SIMULATION, tier: 8, zone: 'lab' },
  'simulated_reality': { id: 'simulated_reality', name: 'Realidade Simulada', emoji: '🕶️', category: ElementCategory.VICTORY, tier: 8, zone: 'lab' },
  'multiverse': { id: 'multiverse', name: 'Multiverso', emoji: '♻', category: ElementCategory.INFINITY, tier: 8, zone: 'lab' },
};

const LAB_RECIPES_RAW: Recipe[] = [
  // Original recipes
  { inputs: ['water', 'water'], output: 'puddle' },
  { inputs: ['earth', 'earth'], output: 'stone' },
  { inputs: ['fire', 'fire'], output: 'heat' },
  { inputs: ['air', 'air'], output: 'wind' },
  { inputs: ['light', 'light'], output: 'shine' },
  { inputs: ['darkness', 'darkness'], output: 'gloom' },
  { inputs: ['puddle', 'puddle'], output: 'lake' },
  { inputs: ['stone', 'stone'], output: 'rock' },
  { inputs: ['heat', 'heat'], output: 'flame' },
  { inputs: ['wind', 'wind'], output: 'whirlwind' },
  { inputs: ['shine', 'shine'], output: 'light_ray' },
  { inputs: ['gloom', 'gloom'], output: 'dense_shadow' },
  { inputs: ['lake', 'lake'], output: 'ocean' },
  { inputs: ['rock', 'rock'], output: 'mountain' },
  { inputs: ['flame', 'flame'], output: 'thermal_energy' },
  { inputs: ['whirlwind', 'whirlwind'], output: 'hurricane' },
  { inputs: ['light_ray', 'light_ray'], output: 'light_beam' },
  { inputs: ['dense_shadow', 'dense_shadow'], output: 'vacuum' },
  { inputs: ['ocean', 'ocean'], output: 'primordial_life' },
  { inputs: ['mountain', 'mountain'], output: 'crystal' },
  { inputs: ['thermal_energy', 'thermal_energy'], output: 'electricity' },
  { inputs: ['hurricane', 'hurricane'], output: 'wave' },
  { inputs: ['light_beam', 'light_beam'], output: 'prism' },
  { inputs: ['vacuum', 'vacuum'], output: 'black_hole' },
  { inputs: ['primordial_life', 'primordial_life'], output: 'dna' },
  { inputs: ['crystal', 'crystal'], output: 'crystal_core' },
  { inputs: ['electricity', 'electricity'], output: 'circuit' },
  { inputs: ['wave', 'wave'], output: 'signal' },
  { inputs: ['prism', 'prism'], output: 'screen' },
  { inputs: ['black_hole', 'black_hole'], output: 'quantum_logic' },
  { inputs: ['dna', 'dna'], output: 'consciousness' },
  { inputs: ['crystal_core', 'crystal_core'], output: 'quantum_core' },
  { inputs: ['circuit', 'circuit'], output: 'chip' },
  { inputs: ['signal', 'signal'], output: 'network' },
  { inputs: ['screen', 'screen'], output: 'graphics_engine' },
  { inputs: ['quantum_logic', 'quantum_logic'], output: 'simple_ai' },
  { inputs: ['consciousness', 'consciousness'], output: 'npc' },
  { inputs: ['quantum_core', 'quantum_core'], output: 'game_engine' },
  { inputs: ['chip', 'chip'], output: 'neural_net' },
  { inputs: ['network', 'network'], output: 'virtual_world' },
  { inputs: ['graphics_engine', 'graphics_engine'], output: 'simulated_reality' },
  { inputs: ['simple_ai', 'simple_ai'], output: 'multiverse' },
];

const LAB_LINEAGES: Record<string, string[]> = {
  water: ['water', 'puddle', 'lake', 'ocean', 'primordial_life', 'dna', 'consciousness', 'npc'],
  fire: ['fire', 'heat', 'flame', 'thermal_energy', 'electricity', 'circuit', 'chip', 'neural_net'],
  earth: ['earth', 'stone', 'rock', 'mountain', 'crystal', 'crystal_core', 'quantum_core', 'game_engine'],
  air: ['air', 'wind', 'whirlwind', 'hurricane', 'wave', 'signal', 'network', 'virtual_world'],
  light: ['light', 'shine', 'light_ray', 'light_beam', 'prism', 'screen', 'graphics_engine', 'simulated_reality'],
  darkness: ['darkness', 'gloom', 'dense_shadow', 'vacuum', 'black_hole', 'quantum_logic', 'simple_ai', 'multiverse'],
};

// GENERATE ALL DATA
const zooData = generateZoneData('zoo', ZOO_RAW);
const restaurantData = generateZoneData('restaurant', RESTAURANT_RAW);
const schoolData = generateZoneData('school', SCHOOL_RAW);

export const ELEMENTS: Record<string, GameElement> = {
  ...LAB_ELEMENTS_RAW,
  ...zooData.elements,
  ...restaurantData.elements,
  ...schoolData.elements
};

export const RECIPES: Recipe[] = [
  ...LAB_RECIPES_RAW,
  ...zooData.recipes,
  ...restaurantData.recipes,
  ...schoolData.recipes
];

// Helper to get lineage map per zone
export const ZONE_LINEAGES: Record<ZoneId, Record<string, string[]>> = {
  lab: LAB_LINEAGES,
  zoo: zooData.lineages,
  restaurant: restaurantData.lineages,
  school: schoolData.lineages
};
