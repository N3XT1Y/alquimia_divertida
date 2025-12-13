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

// Helper to determine probabilities and tier definitions based on level
const getExpeditionConfig = (level: number) => {
  // Returns weights (percentages) and specific tiers for { LOW, MID, HIGH } categories
  
  // 1. Level 30-50: New Parameter Request
  // Low: 30% (Tier 4-6)
  // Mid: 40% (Tier 7)
  // High: 30% (Tier 8)
  if (level >= 30) {
    return {
      weights: { low: 30, mid: 40, high: 30 },
      tiers: {
        low: [4, 5, 6],
        mid: [7],
        high: [8]
      }
    };
  }

  // 2. Level 20-29: Previous Request
  // Low: 40% (Tier 4-6)
  // Mid: 45% (Tier 7)
  // High: 15% (Tier 8)
  if (level >= 20) {
    return {
      weights: { low: 40, mid: 45, high: 15 },
      tiers: {
        low: [4, 5, 6],
        mid: [7],
        high: [8]
      }
    };
  }

  // 3. Level 15-19: Previous Request
  // Low: 40% (Tier 3-5)
  // Mid: 45% (Tier 6)
  // High: 15% (Tier 7)
  if (level >= 15) {
    return {
      weights: { low: 40, mid: 45, high: 15 },
      tiers: {
        low: [3, 4, 5],
        mid: [6],
        high: [7]
      }
    };
  }

  // 4. Level 10-14: Previous Request
  // Low: 35% (Tier 3-4)
  // Mid: 50% (Tier 5)
  // High: 15% (Tier 6+)
  if (level >= 10) {
    return {
      weights: { low: 35, mid: 50, high: 15 },
      tiers: {
        low: [3, 4],
        mid: [5],
        high: [6, 7, 8, 9, 10]
      }
    };
  }
  
  // 5. Early game (Levels 5-9): Mostly Low tier
  return {
    weights: { low: 100, mid: 0, high: 0 },
    tiers: {
      low: [3, 4],
      mid: [],
      high: []
    }
  };
};

export const generateSingleOrder = (level: number, knownRecipes: string[], zone: ZoneId): ShippingOrder => {
  // 1. Get all known items for THIS zone
  const knownZoneItems = knownRecipes.filter(id => ELEMENTS[id] && ELEMENTS[id].zone === zone);
  
  // 2. Get roots for this zone THAT ARE UNLOCKED
  const availableRoots = getAvailablePrimaries(level, zone);
  
  // 3. Combine pools
  const allAvailableIds = [...availableRoots, ...knownZoneItems];
  
  // 4. Map to objects for easier filtering
  const allAvailableItems = allAvailableIds
    .map(id => ELEMENTS[id])
    .filter(el => el !== undefined);

  // 5. Get Configuration (Weights & Tier Definitions) for current Level
  const config = getExpeditionConfig(level);
  
  // 6. Roll the dice (0-100)
  const roll = Math.random() * 100;
  
  let targetTiers: number[] = [];
  
  // Determine which category of tiers we want based on the roll
  if (roll < config.weights.low) {
    targetTiers = config.tiers.low;
  } else if (roll < config.weights.low + config.weights.mid) {
    targetTiers = config.tiers.mid;
  } else {
    targetTiers = config.tiers.high;
  }

  // 7. Filter candidates based on the target tiers
  let candidates = allAvailableItems.filter(el => targetTiers.includes(el.tier));

  // 8. FALLBACK SAFETY:
  // If the RNG picked a tier range (e.g. High/Tier 7) that the user hasn't discovered yet,
  // we must fallback to ANY valid item (Tier 3+) to ensure we always generate an order.
  if (candidates.length === 0) {
     candidates = allAvailableItems.filter(el => el.tier >= 3);
  }

  // 9. Absolute fallback (Tier 2) if user somehow has no Tier 3s but is Level 5+ (Rare edge case)
  if (candidates.length === 0) {
     candidates = allAvailableItems.filter(el => el.tier >= 2);
  }

  // 10. Random Selection from final candidates
  const selectedItem = candidates[Math.floor(Math.random() * candidates.length)];
  
  const now = Date.now();
  
  // Reward calculation (Bonus for Expeditions)
  const tier = selectedItem ? selectedItem.tier : 1;
  const reward = Math.ceil(calculateXP(tier) * 0.8) + 10;

  // Expiration Time: 60s to 120s
  const expirationDuration = Math.floor(Math.random() * 60000) + 60000;

  return {
    id: `ord_${now}_${Math.random().toString(36).substr(2, 5)}`,
    itemId: selectedItem ? selectedItem.id : 'water', // Fallback ID just in case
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