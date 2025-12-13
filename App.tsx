import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ELEMENTS, LEVELS, THEMES, TUTORIAL_STEPS, INITIAL_STATE } from './constants';
import { PlayerProgress, CooldownState, DragData, ThemeId, ShippingOrder, ZoneId, ZoneProgress } from './types';
import { calculateXP, findRecipe, getUpdatedCooldowns, getSlotCount, getXPForNextLevel, generateSingleOrder, applyPartialCooldownReset, getOrderSpawnCooldown, getMilestonePauseDuration, getCurrentWeekId } from './services/gameLogic';
import { supabase } from './services/supabaseClient';
import PrimarySidebar from './components/PrimarySidebar';
import Workspace from './components/Workspace';
import ShippingTerminal from './components/ShippingTerminal';
import StatusPanel from './components/StatusPanel';
import Login from './components/Login';
import ProfileModal from './components/ProfileModal';
import CommunityModal from './components/CommunityModal';
import ZoneSelector from './components/ZoneSelector';
import MobileSourceDock from './components/MobileSourceDock';
import LevelUpModal from './components/LevelUpModal';
import { Loader2, ArrowLeft, X } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<PlayerProgress>(INITIAL_STATE);
  const [cooldowns, setCooldowns] = useState<CooldownState>({});
  const [feedbackMessage, setFeedbackMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCommunityOpen, setIsCommunityOpen] = useState(false);
  const [activeZone, setActiveZone] = useState<ZoneId | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [weeklyResetPending, setWeeklyResetPending] = useState(false); // Flag for deferred notification
  
  // New: Level Up Modal State now includes pending pause duration
  const [levelUpModalData, setLevelUpModalData] = useState<{level: number, zone: ZoneId, pauseDuration: number} | null>(null);
  const isGamePaused = !!levelUpModalData;

  // Debounce saving
  const saveTimeoutRef = useRef<any>(null);

  // Initialize Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) loadProfile(session.user.id);
      else setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) loadProfile(session.user.id);
      else {
        setProgress(INITIAL_STATE);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
         console.error('Error loading profile:', error);
      }

      if (data) {
        // Migration Logic & Zone Linking
        const hasZones = !!data.zones;
        
        let loadedProgress: PlayerProgress;

        if (hasZones) {
             // DEEP MERGE ZONES: Ensure new zones (Zoo, Restaurant, etc.) exist even if the save is old
             const savedZones = data.zones || {};
             // Start with a fresh set of zones from INITIAL_STATE
             const mergedZones: Record<ZoneId, ZoneProgress> = { ...INITIAL_STATE.zones };

             // Overwrite with saved data where it exists
             (Object.keys(mergedZones) as ZoneId[]).forEach(key => {
                if (savedZones[key]) {
                    mergedZones[key] = {
                        ...mergedZones[key], // Keep defaults for structure safety
                        ...savedZones[key]   // Apply saved values
                    };
                }
             });

             loadedProgress = {
                userId: data.username || 'Alquimista',
                dailyUsage: data.daily_usage || {},
                lastReset: data.last_reset || Date.now(),
                tutorialStep: data.tutorial_step || 1,
                theme: (data.theme as ThemeId) || 'default',
                lives: data.lives !== undefined ? data.lives : 5,
                nextLifeRegenAt: data.next_life_regen_at || 0,
                weeklyPD: data.weekly_pd || 0,
                lastWeekId: data.last_week_id || getCurrentWeekId(),
                zones: mergedZones
            };
        } else {
            // Legacy Migration (Single Zone to Multi Zone)
            loadedProgress = {
                ...INITIAL_STATE,
                userId: data.username || 'Alquimista',
                dailyUsage: data.daily_usage || {},
                lastReset: data.last_reset || Date.now(),
                tutorialStep: data.tutorial_step || 1,
                theme: (data.theme as ThemeId) || 'default',
            };
            
            // Map old flat fields to Lab zone
            loadedProgress.zones.lab = {
                ...loadedProgress.zones.lab,
                level: data.level || 1,
                currentPD: data.current_pd || 0,
                totalPD: data.total_pd || 0,
                knownRecipes: data.known_recipes || [],
                workspace: data.workspace || Array(4).fill(null),
                activeOrders: [],
                nextOrderAt: 0
            };
        }

        // --- WEEKLY RESET LOGIC ---
        const currentWeek = getCurrentWeekId();
        if (loadedProgress.lastWeekId !== currentWeek) {
            loadedProgress.weeklyPD = 0;
            loadedProgress.lastWeekId = currentWeek;
            setWeeklyResetPending(true); // Defer notification to when modal opens
        }

        // Validate workspace sizes and nextOrderAt for ALL zones AND Migrate Orders
        (Object.keys(loadedProgress.zones) as ZoneId[]).forEach(zid => {
            const z = loadedProgress.zones[zid];
            const targetSlots = getSlotCount(z.level);
            if (z.workspace.length < targetSlots) {
                const diff = targetSlots - z.workspace.length;
                z.workspace = [...z.workspace, ...Array(diff).fill(null)];
            }
            // Ensure property exists for migrated saves
            if (z.nextOrderAt === undefined) z.nextOrderAt = 0;

            // --- ORDER MIGRATION (expiresAt -> timeLeft) ---
            if (z.activeOrders) {
                z.activeOrders = z.activeOrders.map((o: any) => {
                    // If old format (has expiresAt but no timeLeft)
                    if (o.expiresAt && o.timeLeft === undefined) {
                        const remaining = Math.max(0, o.expiresAt - Date.now());
                        return { ...o, timeLeft: remaining };
                    }
                    // New format default
                    if (o.timeLeft === undefined) {
                        return { ...o, timeLeft: o.initialDuration || 60000 };
                    }
                    return o;
                });
            }
        });

        if (Date.now() - loadedProgress.lastReset > 24 * 60 * 60 * 1000) {
            loadedProgress.dailyUsage = {};
            loadedProgress.lastReset = Date.now();
            setFeedbackMessage({ text: "Novo Dia: Energias renovadas!", type: 'info' });
        }

        setProgress(loadedProgress);
      }
    } catch (error) {
       console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Auto-Save
  useEffect(() => {
    if (!session || loading) return;

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      const zonesList = Object.values(progress.zones) as ZoneProgress[];
      const globalTotalPD = zonesList.reduce((acc, z) => acc + z.totalPD, 0);
      const maxLevel = Math.max(...zonesList.map(z => z.level));

      const updates = {
        id: session.user.id,
        username: progress.userId,
        // JSONB Column for all zones
        zones: progress.zones,
        
        // Flat columns for global leaderboard
        level: maxLevel,
        total_pd: globalTotalPD,
        weekly_pd: progress.weeklyPD,
        last_week_id: progress.lastWeekId,
        
        // Utility columns
        daily_usage: progress.dailyUsage,
        last_reset: progress.lastReset,
        tutorial_step: progress.tutorialStep,
        theme: progress.theme,
        lives: progress.lives,
        next_life_regen_at: progress.nextLifeRegenAt,
        updated_at: new Date()
      };

      const { error } = await supabase.from('profiles').upsert(updates);
      if (error) console.error('Error saving progress:', error);
    }, 2000);

    return () => clearTimeout(saveTimeoutRef.current);
  }, [progress, session]);


  // Game Loop (Orders & Lives)
  useEffect(() => {
    if (!session || isGamePaused) return; // Stop loop if paused

    const TICK_RATE = 1000;
    const interval = setInterval(() => {
      setProgress(prev => {
        const now = Date.now();
        const newZones = { ...prev.zones };
        let hasChanges = false;
        
        // --- 1. LIFE REGENERATION LOGIC (Global time passes) ---
        let currentLives = prev.lives ?? 5; // Default to 5 if undefined
        let nextRegen = prev.nextLifeRegenAt || 0;
        const REGEN_TIME_MS = 5 * 60 * 1000; // 5 minutes

        if (currentLives < 5) {
            if (nextRegen === 0) {
                nextRegen = now + REGEN_TIME_MS;
                hasChanges = true;
            } else if (now >= nextRegen) {
                currentLives += 1;
                hasChanges = true;
                if (currentLives < 5) {
                    nextRegen = now + REGEN_TIME_MS;
                } else {
                    nextRegen = 0;
                }
            }
        } else {
            if (nextRegen !== 0) {
                nextRegen = 0;
                hasChanges = true;
            }
        }

        let livesLostThisTick = 0;

        // --- 2. ZONE & ORDER LOGIC ---
        (Object.keys(newZones) as ZoneId[]).forEach(zid => {
            const z = newZones[zid];
            
            // Only unlock orders at level 5
            if (z.level < 5) {
                if (z.activeOrders.length > 0) {
                    newZones[zid] = { ...z, activeOrders: [] };
                    hasChanges = true;
                }
                return;
            }

            // --- PAUSE LOGIC: Only decrement orders if this is the ACTIVE ZONE ---
            let updatedOrders = [...z.activeOrders];
            if (zid === activeZone) {
                updatedOrders = updatedOrders.map(o => ({
                    ...o,
                    timeLeft: o.timeLeft - TICK_RATE
                }));
            }

            // DETECT EXPIRED ORDERS (Failures) - based on timeLeft <= 0
            const expiredOrders = updatedOrders.filter(o => o.timeLeft <= 0);
            if (expiredOrders.length > 0) {
                livesLostThisTick += expiredOrders.length;
                hasChanges = true;
            }

            // Keep only unexpired orders
            const unexpiredOrders = updatedOrders.filter(o => o.timeLeft > 0);
            let zoneChanged = unexpiredOrders.length !== z.activeOrders.length;
            
            // Check for tick updates (time decreasing) to trigger render
            if (zid === activeZone && z.activeOrders.length > 0) {
                zoneChanged = true;
            }
            
            // Spawn Logic: 
            if (unexpiredOrders.length < 2 && now >= z.nextOrderAt && currentLives > 0) {
                if (Math.random() < 0.3) {
                   const newOrder = generateSingleOrder(z.level, z.knownRecipes, zid);
                   unexpiredOrders.push(newOrder);
                   
                   const cooldownSec = getOrderSpawnCooldown(z.level);
                   const randomBufferMs = Math.random() * 5000; 
                   const nextTime = now + (cooldownSec * 1000) + randomBufferMs;
                   
                   newZones[zid] = { ...z, activeOrders: unexpiredOrders, nextOrderAt: nextTime };
                   hasChanges = true;
                   zoneChanged = false; // Handled above
                }
            }

            if (zoneChanged) {
                newZones[zid] = { ...z, activeOrders: unexpiredOrders };
                hasChanges = true;
            }
        });

        // --- 3. APPLY LIFE LOSS ---
        if (livesLostThisTick > 0) {
            currentLives = Math.max(0, currentLives - livesLostThisTick);
            // If we just lost a life and weren't regenerating, start regen timer immediately
            if (currentLives < 5 && nextRegen === 0) {
                nextRegen = now + REGEN_TIME_MS;
            }
        }

        // Return updated state if anything changed
        if (hasChanges) {
             return { 
                 ...prev, 
                 zones: newZones, 
                 lives: currentLives, 
                 nextLifeRegenAt: nextRegen 
             };
        }
        return prev;
      });
    }, TICK_RATE); 
    return () => clearInterval(interval);
  }, [session, isGamePaused, activeZone]); 

  const handleLoginSuccess = () => {
      // Session handled by auth listener
  };

  const handleLogout = async () => {
      await supabase.auth.signOut();
      setSession(null);
      setProgress(INITIAL_STATE);
      setActiveZone(null);
  };

  const updateProfile = (name: string, theme: ThemeId) => {
    setProgress(prev => ({ ...prev, userId: name, theme: theme }));
    setIsProfileOpen(false);
  };

  const showFeedback = useCallback((text: string, type: 'success' | 'error' | 'info') => {
    setFeedbackMessage({ text, type });
    setTimeout(() => setFeedbackMessage(null), 2500);
  }, []);

  // --- ACTIONS ---

  const applyExperienceAndCheckLevel = (
    currentZone: ZoneProgress, 
    xpAmount: number, 
    currentZoneId: ZoneId,
    newWorkspaceOverride?: (string | null)[]
  ) => {
    let newPD = currentZone.currentPD + xpAmount;
    let newLevel = currentZone.level;
    let leveledUp = false;
    let milestonePause = 0;

    while (true) {
        const reqXP = getXPForNextLevel(newLevel);
        if (newPD >= reqXP && newLevel < LEVELS.MAX_LEVEL) {
            newPD -= reqXP;
            newLevel++;
            leveledUp = true;
            // Check for 5-level milestone
            if (newLevel % 5 === 0) {
              milestonePause = getMilestonePauseDuration(newLevel);
            }
        } else {
            break;
        }
    }

    if (leveledUp) {
       showFeedback(`Nível ${newLevel} Alcançado!`, 'success');
       if (milestonePause > 0) {
          setLevelUpModalData({ level: newLevel, zone: currentZoneId, pauseDuration: milestonePause });
       }
    }

    let updatedWorkspace = newWorkspaceOverride ? [...newWorkspaceOverride] : [...currentZone.workspace];
    const targetSlots = getSlotCount(newLevel);
    
    if (targetSlots > updatedWorkspace.length) {
        const diff = targetSlots - updatedWorkspace.length;
        updatedWorkspace = [...updatedWorkspace, ...Array(diff).fill(null)];
    }

    return {
        ...currentZone,
        level: newLevel,
        currentPD: newPD,
        totalPD: currentZone.totalPD + xpAmount,
        workspace: updatedWorkspace
    };
  };

  const handleCloseLevelUpModal = () => {
    if (!levelUpModalData || !activeZone) {
      setLevelUpModalData(null);
      return;
    }

    if (levelUpModalData.pauseDuration > 0) {
      const now = Date.now();
      const pauseMs = levelUpModalData.pauseDuration * 1000;
      const nextTime = now + pauseMs;

      setProgress(prev => ({
        ...prev,
        zones: {
          ...prev.zones,
          [activeZone]: {
            ...prev.zones[activeZone],
            nextOrderAt: nextTime
          }
        }
      }));
      
      showFeedback(`Pausa de Abastecimento: ${levelUpModalData.pauseDuration}s`, 'info');
    }

    setLevelUpModalData(null);
  };

  const handleShipItem = (orderId: string, itemId: string) => {
    if (!activeZone || isGamePaused) return;
    
    if (progress.lives <= 0) {
        showFeedback("Sem energia para entregas!", 'error');
        return;
    }

    setProgress(prev => {
      const zoneState = prev.zones[activeZone];
      const order = zoneState.activeOrders.find(o => o.id === orderId);
      if (!order) return prev;

      const xpGained = order.rewardPD;
      setCooldowns(prevCD => applyPartialCooldownReset(prevCD));
      showFeedback(`Entrega Realizada! +${xpGained} PD`, 'success');

      const workspaceCopy = [...zoneState.workspace];
      const slotIndex = workspaceCopy.indexOf(itemId);
      if (slotIndex !== -1) workspaceCopy[slotIndex] = null;

      const updatedZoneState = applyExperienceAndCheckLevel(zoneState, xpGained, activeZone, workspaceCopy);

      const now = Date.now();
      let appliedDelay = 3000 + (Math.random() * 5000); 
      const forcedNextOrderAt = Math.max(zoneState.nextOrderAt, now + appliedDelay);

      return {
        ...prev,
        weeklyPD: (prev.weeklyPD || 0) + xpGained, // Add to Weekly
        zones: {
            ...prev.zones,
            [activeZone]: {
                ...updatedZoneState,
                nextOrderAt: forcedNextOrderAt,
                activeOrders: zoneState.activeOrders.filter(o => o.id !== orderId)
            }
        }
      };
    });
  };

  const checkTutorialProgress = (actionType: 'DROP_SIDEBAR' | 'COMBINE', elementId: string | null, slotIndex: number, success: boolean) => {
    const step = progress.tutorialStep;
    if (step === 99) return;

    if (step === 1 && actionType === 'DROP_SIDEBAR' && elementId === 'water' && slotIndex === 0) {
      setProgress(p => ({ ...p, tutorialStep: 2 }));
    } else if (step === 2 && actionType === 'DROP_SIDEBAR' && elementId === 'water' && slotIndex === 1) {
      setProgress(p => ({ ...p, tutorialStep: 3 }));
    } else if (step === 3 && actionType === 'COMBINE' && success) {
      setProgress(p => ({ ...p, tutorialStep: 99 }));
      showFeedback("Tutorial Completo! Divirta-se!", 'success');
    }
  };

  const handleDropItem = (targetIndex: number, data: DragData) => {
    if (!activeZone || isGamePaused) return;

    const { id, sourceType, sourceIndex } = data;
    const now = Date.now();

    if (!ELEMENTS[id]) return; 

    if (sourceType === 'SIDEBAR' && (cooldowns[id] || 0) > now) {
      showFeedback(`${ELEMENTS[id].name} está descansando!`, 'error');
      return;
    }

    const zoneState = progress.zones[activeZone];
    const currentWorkspace = [...zoneState.workspace];
    const targetItem = currentWorkspace[targetIndex];
    let actionType: 'DROP_SIDEBAR' | 'COMBINE' | 'MOVE' = 'MOVE';
    let success = false;

    // Case 1: Empty Slot
    if (!targetItem) {
      if (sourceType === 'SIDEBAR') {
        currentWorkspace[targetIndex] = id;
        actionType = 'DROP_SIDEBAR';
        success = true;
      } else if (sourceType === 'WORKSPACE' && sourceIndex !== undefined) {
        currentWorkspace[sourceIndex] = null;
        currentWorkspace[targetIndex] = id;
        actionType = 'MOVE';
        success = true;
      }
      
      setProgress(prev => ({ 
          ...prev, 
          zones: { 
              ...prev.zones, 
              [activeZone]: { ...prev.zones[activeZone], workspace: currentWorkspace } 
          } 
      }));

      if (activeZone === 'lab') checkTutorialProgress(actionType as any, id, targetIndex, success);
      return;
    }

    // Case 2: Combine
    if (sourceType === 'WORKSPACE' && sourceIndex === targetIndex) return;

    const ingredientA = id;
    const ingredientB = targetItem;
    actionType = 'COMBINE';

    const { newCooldowns, newUsage } = getUpdatedCooldowns(cooldowns, progress.dailyUsage, [ingredientA, ingredientB], zoneState.level);
    const resultId = findRecipe([ingredientA, ingredientB], zoneState.knownRecipes);

    if (resultId) {
      if (sourceType === 'WORKSPACE' && sourceIndex !== undefined) {
        currentWorkspace[sourceIndex] = null;
      }
      currentWorkspace[targetIndex] = resultId;
      success = true;

      const isNew = !zoneState.knownRecipes.includes(resultId);
      const resultElement = ELEMENTS[resultId];
      let xpGained = isNew ? calculateXP(resultElement.tier) : 0;
      
      if (isNew) showFeedback(`Nova Descoberta: ${resultElement.name}!`, 'success');
      setCooldowns(newCooldowns);

      setProgress(prev => {
          const prevZone = prev.zones[activeZone];
          const baseUpdate = applyExperienceAndCheckLevel(prevZone, xpGained, activeZone, currentWorkspace);
          
          return {
              ...prev,
              weeklyPD: (prev.weeklyPD || 0) + xpGained, // Add to Weekly
              dailyUsage: newUsage,
              zones: {
                  ...prev.zones,
                  [activeZone]: {
                      ...baseUpdate,
                      knownRecipes: isNew ? [...prevZone.knownRecipes, resultId] : prevZone.knownRecipes
                  }
              }
          };
      });

    } else {
      setCooldowns(newCooldowns);
      showFeedback("Combinação falhou.", 'error');
      setProgress(prev => ({ ...prev, dailyUsage: newUsage }));
    }
    
    if (activeZone === 'lab') checkTutorialProgress('COMBINE', null, targetIndex, success);
  };

  const handleDeleteItem = (index: number) => {
    if (!activeZone || isGamePaused) return;
    setProgress(prev => {
        const newWorkspace = [...prev.zones[activeZone].workspace];
        newWorkspace[index] = null;
        return {
            ...prev,
            zones: {
                ...prev.zones,
                [activeZone]: {
                    ...prev.zones[activeZone],
                    workspace: newWorkspace
                }
            }
        };
    });
  };

  const handleReturnToZones = () => {
    setActiveZone(null);
    setIsMobileMenuOpen(false);
  };

  if (loading) {
      return (
          <div className="h-screen w-full flex items-center justify-center bg-sky-50 text-slate-400">
              <Loader2 className="w-12 h-12 animate-spin" />
          </div>
      )
  }

  if (!session) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const currentTheme = THEMES[progress.theme];
  const tutorialData = (activeZone === 'lab' && progress.tutorialStep < 99) ? TUTORIAL_STEPS[progress.tutorialStep as keyof typeof TUTORIAL_STEPS] : null;
  const currentGlobalLevel = Math.max(...(Object.values(progress.zones) as ZoneProgress[]).map(z => z.level));

  // --- GLOBAL PROGRESS FOR WORLD VIEW ---
  // When no zone is active, we display global stats in the StatusPanel
  let displayProgress: ZoneProgress | null = null;

  if (activeZone) {
      displayProgress = progress.zones[activeZone];
  } else {
      const zonesList = Object.values(progress.zones) as ZoneProgress[];
      const globalTotalPD = zonesList.reduce((acc, z) => acc + z.totalPD, 0);
      const sumLevels = zonesList.reduce((acc, z) => acc + z.level, 0);
      
      // Construct a fake zone progress for display purposes
      displayProgress = {
          level: sumLevels, // Show sum of levels as the "Badge Level"
          currentPD: globalTotalPD, // Show TOTAL GLOBAL PD in the bar
          totalPD: globalTotalPD,
          knownRecipes: [],
          workspace: [],
          activeOrders: [],
          nextOrderAt: 0
      };
  }

  return (
    <div className={`h-full ${currentTheme.bg} text-slate-700 flex flex-col font-sans overflow-hidden`}>
      <StatusPanel 
        progress={displayProgress}
        userId={progress.userId}
        theme={currentTheme}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenCommunity={() => setIsCommunityOpen(true)}
        onOpenMobileMenu={activeZone ? () => setIsMobileMenuOpen(true) : undefined}
        zoneName={activeZone ? activeZone.toUpperCase() : "MUNDO"}
        lives={progress.lives ?? 5}
        nextLifeRegenAt={progress.nextLifeRegenAt || 0}
      />

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        
        {!activeZone ? (
           <ZoneSelector onSelectZone={setActiveZone} currentLevel={currentGlobalLevel} />
        ) : (
          <>
            <main className={`flex-1 flex flex-col relative ${currentTheme.bg} [background-image:radial-gradient(rgba(0,0,0,0.1)_1px,transparent_1px)] [background-size:16px_16px] overflow-hidden`}>
              
              {/* Desktop Absolute Elements */}
              <button 
                onClick={handleReturnToZones}
                className="absolute top-2 left-2 z-40 bg-white p-2 rounded-xl shadow-md border-2 border-slate-200 text-slate-500 hover:text-slate-800 font-bold text-xs uppercase flex items-center gap-2"
              >
                 <ArrowLeft size={16} /> <span className="hidden md:inline">Zonas</span>
              </button>

              {progress.zones[activeZone].level >= 5 && (
                // CHANGED: Added z-50 and removed pointer-events-none to fix drag and drop overlap issues on desktop
                <div className="hidden md:block absolute top-2 right-2 md:left-44 z-50">
                   <ShippingTerminal 
                      orders={progress.zones[activeZone].activeOrders}
                      onShipItem={handleShipItem}
                      theme={currentTheme}
                    />
                </div>
              )}

              {/* Mobile Shipping Terminal Position (Full Width Flow) */}
              {progress.zones[activeZone].level >= 5 && (
                 <div className="md:hidden w-full px-2 mt-12 mb-2 z-30">
                    <ShippingTerminal 
                        orders={progress.zones[activeZone].activeOrders}
                        onShipItem={handleShipItem}
                        theme={currentTheme}
                    />
                 </div>
              )}

              {/* Workspace Container - Added bottom padding for Mobile Dock */}
              <div className="flex-1 overflow-y-auto p-2 pb-32 md:p-4 md:pb-4 flex flex-col items-center pt-2 md:pt-16">
                 <Workspace 
                  workspace={progress.zones[activeZone].workspace}
                  cooldowns={cooldowns}
                  onDropItem={handleDropItem}
                  onDeleteItem={handleDeleteItem}
                  theme={currentTheme}
                  tutorialStep={tutorialData}
                />
              </div>

              {/* Mobile Fixed Dock */}
              <MobileSourceDock 
                 activeZone={activeZone}
                 cooldowns={cooldowns}
                 level={progress.zones[activeZone].level}
                 theme={currentTheme}
              />
            </main>

            {/* Desktop Sidebar (Hidden on Mobile, replaced by Dock + Menu) */}
            <div className="hidden md:block h-full w-80 border-l-4 border-slate-300 z-30 shrink-0">
               <PrimarySidebar 
                knownRecipes={progress.zones[activeZone].knownRecipes} 
                cooldowns={cooldowns} 
                theme={currentTheme}
                tutorialHighlight={tutorialData ? (tutorialData as any).targetElement : null}
                level={progress.zones[activeZone].level}
                activeZone={activeZone}
              />
            </div>

            {/* Mobile Sidebar Menu (Drawer) */}
            {isMobileMenuOpen && (
              <div className="absolute inset-0 z-50 md:hidden flex justify-end">
                {/* Backdrop */}
                <div 
                  className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in"
                  onClick={() => setIsMobileMenuOpen(false)}
                ></div>
                
                {/* Drawer Content */}
                <div className="relative w-4/5 h-full bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
                  <div className="p-4 border-b flex justify-between items-center bg-slate-50">
                    <h2 className="font-black text-lg text-slate-700 uppercase">Evolução</h2>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 bg-slate-200 rounded-full">
                      <X size={20} />
                    </button>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    {/* Reusing PrimarySidebar but hiding sources */}
                    <PrimarySidebar 
                      knownRecipes={progress.zones[activeZone].knownRecipes} 
                      cooldowns={cooldowns} 
                      theme={currentTheme}
                      tutorialHighlight={tutorialData ? (tutorialData as any).targetElement : null}
                      level={progress.zones[activeZone].level}
                      activeZone={activeZone}
                      hideSources={true}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Level Up Celebration Modal (Freezes Game) */}
        {levelUpModalData && (
          <LevelUpModal 
            level={levelUpModalData.level} 
            zone={levelUpModalData.zone} 
            theme={currentTheme}
            onClose={handleCloseLevelUpModal}
          />
        )}

        {feedbackMessage && (
          <div className={`fixed top-20 left-1/2 transform -translate-x-1/2 z-[100] px-6 py-3 rounded-xl font-black shadow-xl border-4 text-sm whitespace-nowrap animate-in zoom-in duration-300 pointer-events-none
            ${feedbackMessage.type === 'success' ? 'bg-green-400 border-green-600 text-white' : 
              feedbackMessage.type === 'error' ? 'bg-red-400 border-red-600 text-white' : 'bg-blue-400 border-blue-600 text-white'
            }`}>
            {feedbackMessage.text}
          </div>
        )}

      </div>

      {isProfileOpen && (
        <ProfileModal 
          currentName={progress.userId} 
          currentTheme={progress.theme} 
          onClose={() => setIsProfileOpen(false)} 
          onSave={updateProfile}
          onLogout={handleLogout}
        />
      )}

      {isCommunityOpen && (
        <CommunityModal 
          theme={progress.theme}
          onClose={() => setIsCommunityOpen(false)}
          currentUserId={session.user.id}
          shouldNotifyReset={weeklyResetPending}
          onResetNotified={() => setWeeklyResetPending(false)}
          onShowFeedback={showFeedback}
        />
      )}
    </div>
  );
}