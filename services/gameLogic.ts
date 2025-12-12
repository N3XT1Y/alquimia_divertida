import { ELEMENTS, CD_CONFIG, RECIPES } from '../constants';
import { CooldownState, ElementCategory, ShippingOrder } from '../types';

// Helper to check if two arrays have same contents (order independent)
const arraysEqual = (a: string[], b: string[]) => {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((val, index) => val === sortedB[index]);
};

export const calculateXP = (tier: number): number => {
  if (tier <= 1) return 0;
  return 10 * Math.pow(2, tier - 2);
};

export const getSlotCount = (level: number): number => {
  // Base: Level 1 starts with 4 slots
  let slots = 4;

  if (level > 1) {
    // Phase 1: Levels 2 to 8 (+2 slots per level)
    const phase1Levels = Math.min(level, 8) - 1;
    slots += phase1Levels * 2;
  }

  if (level > 8) {
    // Phase 2: Levels 9 to 15 (+1 slot per level)
    const phase2Levels = Math.min(level, 15) - 8;
    slots += phase2Levels * 1;
  }

  // Cap at 25 slots (Level 15+)
  return slots;
};

export const getXPForNextLevel = (level: number): number => {
  if (level >= 7) return 100;
  return 30 + ((level - 1) * 10);
};

export const getAvailablePrimaries = (level: number): string[] => {
  const available = ['water']; 
  if (level >= 3) available.push('fire');
  if (level >= 4) available.push('earth');
  if (level >= 5) available.push('air');
  if (level >= 8) available.push('light');
  if (level >= 12) available.push('darkness');
  return available;
};

export const getUpdatedCooldowns = (
  currentCooldowns: CooldownState,
  dailyUsage: Record<string, number>,
  itemIds: string[],
  playerLevel: number
): { newCooldowns: CooldownState; newUsage: Record<string, number> } => {
  const newCooldowns = { ...currentCooldowns };
  const newUsage = { ...dailyUsage };
  const now = Date.now();

  itemIds.forEach((id) => {
    if (!ELEMENTS[id]) return;

    const uses = (newUsage[id] || 0) + 1;
    newUsage[id] = uses;

    const isBase = ELEMENTS[id].category === ElementCategory.BASE;

    if (isBase) {
      if (uses > 0 && uses % CD_CONFIG.USES_PER_CYCLE === 0) {
        const cycle = Math.floor(uses / CD_CONFIG.USES_PER_CYCLE);
        const durationSeconds = CD_CONFIG.BASE_SECONDS + ((cycle - 1) * CD_CONFIG.INCREMENT_PER_CYCLE);
        const finalDurationMs = durationSeconds * 1000;
        newCooldowns[id] = now + finalDurationMs;
      }
    } 
  });

  return { newCooldowns, newUsage };
};

export const findRecipe = (inputIds: string[], knownRecipes: string[]): string | null => {
  const matches = RECIPES.filter((r) => arraysEqual(r.inputs, inputIds));

  if (matches.length === 0) return null;

  const conditionalMatch = matches.find(r => 
    r.condition && knownRecipes.includes(r.condition)
  );

  if (conditionalMatch) {
    return conditionalMatch.output;
  }

  const defaultMatch = matches.find(r => !r.condition);
  return defaultMatch ? defaultMatch.output : null;
};

// --- LOGISTICS / EXPEDITION LOGIC ---

const NPC_NAMES = [
  "Indústria", "Sociedade", "Laboratório", "Guilda", "Prefeitura", "Mercado", "Escola"
];

// Generates a SINGLE order now, with stricter tier requirements
export const generateSingleOrder = (level: number, knownRecipes: string[]): ShippingOrder => {
  const primaries = getAvailablePrimaries(level);
  const allKnown = [...primaries, ...knownRecipes];
  
  // Filter for higher complexity: Tier 3 or higher preferred
  let candidates = allKnown.filter(id => {
    const el = ELEMENTS[id];
    return el && el.tier >= 3;
  });

  // Fallback 1: Tier 2 if no Tier 3
  if (candidates.length === 0) {
    candidates = allKnown.filter(id => {
        const el = ELEMENTS[id];
        return el && el.tier >= 2;
    });
  }

  // Fallback 2: Anything (Level 1 players)
  if (candidates.length === 0) {
    candidates = allKnown;
  }
  
  // Cap difficulty based on level
  candidates = candidates.filter(id => {
      const el = ELEMENTS[id];
      return el.tier <= Math.max(1, Math.ceil(level / 5) + 3);
  });

  // Safety net
  if (candidates.length === 0) candidates = ['water'];

  const now = Date.now();
  const randomItemId = candidates[Math.floor(Math.random() * candidates.length)];
  const item = ELEMENTS[randomItemId];
  
  // Reward calculation (Bonus for Expeditions)
  const reward = Math.ceil(calculateXP(item.tier) * 0.8) + 10;

  // Expiration Time: 60s to 120s (Generous time because orders are rare)
  const expirationDuration = Math.floor(Math.random() * 60000) + 60000;

  return {
    id: `ord_${now}_${Math.random().toString(36).substr(2, 5)}`,
    itemId: randomItemId,
    npcName: NPC_NAMES[Math.floor(Math.random() * NPC_NAMES.length)],
    rewardPD: reward,
    status: 'PENDING',
    expiresAt: now + expirationDuration,
    initialDuration: expirationDuration
  };
};

export const applyPartialCooldownReset = (cooldowns: CooldownState): CooldownState => {
  const newCooldowns = { ...cooldowns };
  const keys = Object.keys(newCooldowns);
  const now = Date.now();

  keys.forEach(key => {
    if (newCooldowns[key] > now) {
      const remaining = newCooldowns[key] - now;
      const reduction = remaining * 0.3; // 30% reduction
      newCooldowns[key] = newCooldowns[key] - reduction;
      
      if (newCooldowns[key] - now < 1000) {
        delete newCooldowns[key];
      }
    }
  });

  return newCooldowns;
};