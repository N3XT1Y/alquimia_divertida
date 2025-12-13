import { ELEMENTS, CD_CONFIG, RECIPES, ZONE_LINEAGES } from '../constants';
import { CooldownState, ElementCategory, ShippingOrder, ZoneId } from '../types';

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

// --- NEW HELPER FOR WEEKLY RESET ---
export const getCurrentWeekId = (): string => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  // Set to nearest Thursday: current date + 4 - current day number
  // Make Sunday's day number 7
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const year = d.getFullYear();
  // Calculate full weeks to nearest Thursday
  const weekNo = Math.ceil((((d.getTime() - new Date(year, 0, 1).getTime()) / 86400000) + 1) / 7);
  return `${year}-W${weekNo}`;
};

export const getAvailablePrimaries = (level: number, zone: ZoneId): string[] => {
  const roots = Object.keys(ZONE_LINEAGES[zone] || {});
  // Define progression thresholds for array indices: 0->Lvl1, 1->Lvl3, 2->Lvl4, 3->Lvl5, 4->Lvl8, 5->Lvl12
  const thresholds = [1, 3, 4, 5, 8, 12];

  return roots.filter((_, index) => {
    const required = thresholds[index] || 1;
    return level >= required;
  });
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

    // Only apply cooldowns to base elements (primaries)
    // In new zones, tier 1 items are roots.
    const isBase = ELEMENTS[id].tier === 1;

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

// Calculates the "Stop" duration between orders (Standard loop)
export const getOrderSpawnCooldown = (level: number): number => {
  if (level < 5) return 0;
  
  // Logic:
  // Level 5-9: 10s
  // Level 10-14: 15s
  // Level 15-19: 20s
  // Formula: 10 + 5 * floor((Level - 5) / 5)
  
  const multiplier = Math.floor((level - 5) / 5);
  return 10 + (multiplier * 5);
};

// New: Calculates the Pause duration specifically when hitting a milestone level (5, 10, 15...)
export const getMilestonePauseDuration = (level: number): number => {
  if (level < 5) return 0;
  // Level 5: 10s
  // Level 10: 15s
  // Level 15: 20s
  const milestonesPassed = Math.floor((level - 5) / 5);
  return 10 + (milestonesPassed * 5);
};

export const generateSingleOrder = (level: number, knownRecipes: string[], zone: ZoneId): ShippingOrder => {
  // 1. Get all known items for THIS zone
  const knownZoneItems = knownRecipes.filter(id => ELEMENTS[id] && ELEMENTS[id].zone === zone);
  
  // 2. Get roots for this zone THAT ARE UNLOCKED
  const availableRoots = getAvailablePrimaries(level, zone);
  const allAvailable = [...availableRoots, ...knownZoneItems];

  // 3. Select Random Candidate
  // REQUIREMENT: Must be Tier 3 or higher.
  
  let candidates = allAvailable.filter(id => {
    const el = ELEMENTS[id];
    // Strict Tier 3+ check
    return el && el.tier >= 3; 
  });

  // Fallback: If player has unlocked orders (Lvl 5) but hasn't discovered any Tier 3 items yet,
  // we allow Tier 2 temporarily to prevent the system from hanging, but priority is Tier 3.
  if (candidates.length === 0) {
    candidates = allAvailable.filter(id => {
        const el = ELEMENTS[id];
        return el && el.tier >= 2;
    });
  }
  
  // Second Fallback (Rare): Just in case
  if (candidates.length === 0) {
      candidates = allAvailable;
  }

  // Cap difficulty based on level (but keep minimum Tier 3 requirement if possible)
  const maxTierForLevel = Math.max(3, Math.ceil(level / 3) + 2);
  const cappedCandidates = candidates.filter(id => ELEMENTS[id].tier <= maxTierForLevel);
  
  if (cappedCandidates.length > 0) {
      candidates = cappedCandidates;
  }

  const now = Date.now();
  // RANDOM SELECTION
  const randomItemId = candidates[Math.floor(Math.random() * candidates.length)];
  const item = ELEMENTS[randomItemId];
  
  // Reward calculation (Bonus for Expeditions)
  const tier = item ? item.tier : 1;
  const reward = Math.ceil(calculateXP(tier) * 0.8) + 10;

  // Expiration Time: 60s to 120s
  const expirationDuration = Math.floor(Math.random() * 60000) + 60000;

  return {
    id: `ord_${now}_${Math.random().toString(36).substr(2, 5)}`,
    itemId: randomItemId,
    rewardPD: reward,
    status: 'PENDING',
    timeLeft: expirationDuration, // Using relative time instead of absolute expiresAt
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