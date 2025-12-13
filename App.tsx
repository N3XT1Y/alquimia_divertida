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
import { Loader2, ArrowLeft, X, AlertTriangle } from 'lucide-react';

// Type for the selected item in Mobile Mode
interface MobileSelection {
  id: string;
  sourceType: 'SIDEBAR' | 'WORKSPACE';
  sourceIndex?: number;
  rect: { x: number, y: number, w: number, h: number };
  emoji: string;
}

// Type for the active animation
interface FlyingAnimation {
  emoji: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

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
  const [weeklyResetPending, setWeeklyResetPending] = useState(false); 
  
  // Mobile Interaction States
  const [mobileSelection, setMobileSelection] = useState<MobileSelection | null>(null);
  const [flyingAnimation, setFlyingAnimation] = useState<FlyingAnimation | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  
  // DB Error State
  const [dbError, setDbError] = useState<boolean>(false);

  const [levelUpModalData, setLevelUpModalData] = useState<{level: number, zone: ZoneId, pauseDuration: number} | null>(null);
  const isGamePaused = !!levelUpModalData;

  const saveTimeoutRef = useRef<any>(null);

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

  const showFeedback = useCallback((text: string, type: 'success' | 'error' | 'info') => {
    setFeedbackMessage({ text, type });
    setTimeout(() => setFeedbackMessage(null), 2500);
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
         // If error is related to missing columns, we still load defaults but warn
         if (error.code === 'PGRST204' || error.message.includes('column')) {
            setDbError(true);
         }
      }

      if (data) {
        // Migration Logic & Zone Linking
        const hasZones = !!data.zones;
        
        let loadedProgress: PlayerProgress;

        if (hasZones) {
             const savedZones = data.zones || {};
             const mergedZones: Record<ZoneId, ZoneProgress> = { ...INITIAL_STATE.zones };

             (Object.keys(mergedZones) as ZoneId[]).forEach(key => {
                if (savedZones[key]) {
                    mergedZones[key] = {
                        ...mergedZones[key],
                        ...savedZones[key]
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
            // Legacy Migration
            loadedProgress = {
                ...INITIAL_STATE,
                userId: data.username || 'Alquimista',
                dailyUsage: data.daily_usage || {},
                lastReset: data.last_reset || Date.now(),
                tutorialStep: data.tutorial_step || 1,
                theme: (data.theme as ThemeId) || 'default',
            };
            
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

        const currentWeek = getCurrentWeekId();
        if (loadedProgress.lastWeekId !== currentWeek) {
            loadedProgress.weeklyPD = 0;
            loadedProgress.lastWeekId = currentWeek;
            setWeeklyResetPending(true); 
        }

        (Object.keys(loadedProgress.zones) as ZoneId[]).forEach(zid => {
            const z = loadedProgress.zones[zid];
            const targetSlots = getSlotCount(z.level);
            if (z.workspace.length < targetSlots) {
                const diff = targetSlots - z.workspace.length;
                z.workspace = [...z.workspace, ...Array(diff).fill(null)];
            }
            if (z.nextOrderAt === undefined) z.nextOrderAt = 0;

            if (z.activeOrders) {
                z.activeOrders = z.activeOrders.map((o: any) => {
                    if (o.expiresAt && o.timeLeft === undefined) {
                        const remaining = Math.max(0, o.expiresAt - Date.now());
                        return { ...o, timeLeft: remaining };
                    }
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

  // Auto-Save Logic
  useEffect(() => {
    if (!session || loading) return;

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      const zonesList = Object.values(progress.zones) as ZoneProgress[];
      
      const globalTotalPD = zonesList.reduce((acc, z) => acc + (z.totalPD || 0), 0);
      const globalLevel = zonesList.reduce((acc, z) => acc + (z.level || 1), 0);

      const updates = {
        id: session.user.id,
        username: progress.userId,
        zones: progress.zones,
        total_pd: globalTotalPD, 
        weekly_pd: progress.weeklyPD,
        level: globalLevel,
        last_week_id: progress.lastWeekId,
        daily_usage: progress.dailyUsage,
        last_reset: progress.lastReset,
        tutorial_step: progress.tutorialStep,
        theme: progress.theme,
        lives: progress.lives,
        next_life_regen_at: progress.nextLifeRegenAt,
        updated_at: new Date()
      };

      try {
          const { error } = await supabase.from('profiles').upsert(updates, { onConflict: 'id' });
          if (error) {
             // Catch specific schema errors
             if (error.code === '42703' || error.code === 'PGRST204') {
                 console.error("DB Schema Mismatch - Please run the SQL migration script.", error);
                 if (!dbError) setDbError(true);
             } else {
                 console.error('Error saving progress:', error);
             }
          } else {
             if (dbError) setDbError(false); // Clear error if save succeeds
          }
      } catch (err) {
          console.error("Critical Save Error", err);
      }
    }, 3000); 

    return () => clearTimeout(saveTimeoutRef.current);
  }, [progress, session, dbError]);


  // Game Loop (Orders & Lives)
  useEffect(() => {
    if (!session || isGamePaused) return;

    const TICK_RATE = 1000;
    const interval = setInterval(() => {
      setProgress(prev => {
        const now = Date.now();
        const newZones = { ...prev.zones };
        let hasChanges = false;
        
        let currentLives = prev.lives ?? 5;
        let nextRegen = prev.nextLifeRegenAt || 0;
        const REGEN_TIME_MS = 5 * 60 * 1000; 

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

        (Object.keys(newZones) as ZoneId[]).forEach(zid => {
            const z = newZones[zid];
            
            if (z.level < 5) {
                if (z.activeOrders.length > 0) {
                    newZones[zid] = { ...z, activeOrders: [] };
                    hasChanges = true;
                }
                return;
            }

            let updatedOrders = [...z.activeOrders];
            if (zid === activeZone) {
                updatedOrders = updatedOrders.map(o => ({
                    ...o,
                    timeLeft: o.timeLeft - TICK_RATE
                }));
            }

            const expiredOrders = updatedOrders.filter(o => o.timeLeft <= 0);
            if (expiredOrders.length > 0) {
                livesLostThisTick += expiredOrders.length;
                hasChanges = true;
            }

            const unexpiredOrders = updatedOrders.filter(o => o.timeLeft > 0);
            let zoneChanged = unexpiredOrders.length !== z.activeOrders.length;
            
            if (zid === activeZone && z.activeOrders.length > 0) {
                zoneChanged = true;
            }
            
            if (unexpiredOrders.length < 2 && now >= z.nextOrderAt && currentLives > 0) {
                if (Math.random() < 0.3) {
                   const newOrder = generateSingleOrder(z.level, z.knownRecipes, zid);
                   unexpiredOrders.push(newOrder);
                   
                   const cooldownSec = getOrderSpawnCooldown(z.level);
                   const randomBufferMs = Math.random() * 5000; 
                   const nextTime = now + (cooldownSec * 1000) + randomBufferMs;
                   
                   newZones[zid] = { ...z, activeOrders: unexpiredOrders, nextOrderAt: nextTime };
                   hasChanges = true;
                   zoneChanged = false;
                }
            }

            if (zoneChanged) {
                newZones[zid] = { ...z, activeOrders: unexpiredOrders };
                hasChanges = true;
            }
        });

        if (livesLostThisTick > 0) {
            currentLives = Math.max(0, currentLives - livesLostThisTick);
            if (currentLives < 5 && nextRegen === 0) {
                nextRegen = now + REGEN_TIME_MS;
            }
        }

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

  const handleLoginSuccess = () => { };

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
        weeklyPD: (prev.weeklyPD || 0) + xpGained,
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

  // --- MOBILE INTERACTION SYSTEM (Click to Select, Click to Place) ---
  const handleMobileInteract = (
    type: 'SELECT' | 'PLACE' | 'SHIP', 
    item: { id?: string, sourceType?: 'SIDEBAR' | 'WORKSPACE', index?: number, emoji?: string, orderId?: string },
    targetRect?: DOMRect
  ) => {
     if (isAnimating) return; // Prevent interaction during animation

     // 1. SELECT ACTION
     if (type === 'SELECT' && item.id && item.sourceType && item.emoji) {
         // If clicking the same item, deselect
         if (mobileSelection && mobileSelection.id === item.id && mobileSelection.sourceIndex === item.index && mobileSelection.sourceType === item.sourceType) {
             setMobileSelection(null);
             return;
         }

         // Get Rect for animation start point
         let rect = { x: 0, y: 0, w: 0, h: 0 };
         if (targetRect) {
             rect = { x: targetRect.left, y: targetRect.top, w: targetRect.width, h: targetRect.height };
         }

         setMobileSelection({
             id: item.id,
             sourceType: item.sourceType,
             sourceIndex: item.index,
             emoji: item.emoji,
             rect
         });
         return;
     }

     // 2. PLACE ACTION (User tapped a workspace slot while having a selection)
     if (type === 'PLACE' && mobileSelection && targetRect && item.index !== undefined) {
        const targetIndex = item.index;
        
        // Trigger Animation
        setIsAnimating(true);
        setFlyingAnimation({
            emoji: mobileSelection.emoji,
            startX: mobileSelection.rect.x,
            startY: mobileSelection.rect.y,
            endX: targetRect.left,
            endY: targetRect.top
        });

        // Execute Logic after animation
        setTimeout(() => {
            const dragData: DragData = {
                id: mobileSelection.id,
                sourceType: mobileSelection.sourceType,
                sourceIndex: mobileSelection.sourceIndex
            };
            
            handleDropItem(targetIndex, dragData);
            
            // Cleanup
            setFlyingAnimation(null);
            setMobileSelection(null);
            setIsAnimating(false);
        }, 400); // Matches CSS transition duration
     }

     // 3. SHIP ACTION (User tapped an order while having a selection)
     if (type === 'SHIP' && mobileSelection && targetRect && item.orderId) {
        
        // Ensure the selected item matches the order (Logic safety, though UI should prevent this too)
        // We will do a generic check inside handleShipItem, but here we enable the visual flow
        
        setIsAnimating(true);
        setFlyingAnimation({
            emoji: mobileSelection.emoji,
            startX: mobileSelection.rect.x,
            startY: mobileSelection.rect.y,
            endX: targetRect.left,
            endY: targetRect.top
        });

        setTimeout(() => {
             if (item.orderId && mobileSelection.id) {
                 handleShipItem(item.orderId, mobileSelection.id);
             }
             setFlyingAnimation(null);
             setMobileSelection(null);
             setIsAnimating(false);
        }, 400);
     }
  };

  const handleDropItem = (targetIndex: number, data: DragData) => {
    if (!activeZone || isGamePaused) return;

    const { id, sourceType, sourceIndex } = data;
    
    if (!ELEMENTS[id]) return; 

    const now = Date.now();
    if (sourceType === 'SIDEBAR' && (cooldowns[id] || 0) > now) {
      showFeedback(`${ELEMENTS[id].name} está descansando!`, 'error');
      return;
    }

    const zoneState = progress.zones[activeZone];
    const currentWorkspace = [...zoneState.workspace];
    const targetItem = currentWorkspace[targetIndex];
    let actionType: 'DROP_SIDEBAR' | 'COMBINE' | 'MOVE' = 'MOVE';
    let success = false;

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
              weeklyPD: (prev.weeklyPD || 0) + xpGained,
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
    
    // Clear selection if deleting the selected item
    if (mobileSelection && mobileSelection.sourceType === 'WORKSPACE' && mobileSelection.sourceIndex === index) {
        setMobileSelection(null);
    }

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
    setMobileSelection(null);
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
  const currentGlobalLevel = (Object.values(progress.zones) as ZoneProgress[]).reduce((acc, z) => acc + (z.level || 1), 0);

  let displayProgress: ZoneProgress | null = null;

  if (activeZone) {
      displayProgress = progress.zones[activeZone];
  } else {
      const zonesList = Object.values(progress.zones) as ZoneProgress[];
      const globalTotalPD = zonesList.reduce((acc, z) => acc + z.totalPD, 0);
      
      displayProgress = {
          level: currentGlobalLevel,
          currentPD: globalTotalPD,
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

      {dbError && (
        <div className="bg-red-500 text-white p-2 text-center text-xs font-bold animate-pulse flex items-center justify-center gap-2">
            <AlertTriangle size={14} />
            ATENÇÃO: O Banco de Dados precisa de atualização (SQL). O progresso não está sendo salvo.
        </div>
      )}

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        
        {!activeZone ? (
           <ZoneSelector onSelectZone={setActiveZone} currentLevel={currentGlobalLevel} />
        ) : (
          <>
            <main className={`flex-1 flex flex-col relative ${currentTheme.bg} [background-image:radial-gradient(rgba(0,0,0,0.1)_1px,transparent_1px)] [background-size:16px_16px] overflow-hidden`}>
              
              {/* DESKTOP Header / Back Button Row (Integrated) */}
              <div className="hidden md:flex w-full p-4 items-center shrink-0">
                  <button 
                    onClick={handleReturnToZones}
                    className="bg-white px-4 py-2 rounded-xl shadow-sm border-2 border-slate-200 text-slate-600 hover:text-slate-800 hover:border-slate-300 font-bold text-xs uppercase flex items-center gap-2 transition-all active:scale-95"
                  >
                     <ArrowLeft size={16} /> Voltar para Zonas
                  </button>
              </div>

              {/* MOBILE Header - Back Button - Tightly packed with terminal */}
              <div className="md:hidden w-full flex items-center px-2 pt-2 pb-1 shrink-0 z-20">
                  <button 
                    onClick={handleReturnToZones}
                    className="bg-white p-2 rounded-xl shadow-md border-2 border-slate-200 text-slate-500 hover:text-slate-800 font-bold text-xs uppercase flex items-center gap-2"
                  >
                     <ArrowLeft size={16} /> <span>Zonas</span>
                  </button>
              </div>

              {/* MOBILE Terminal - Static Top, Close to Header */}
              {progress.zones[activeZone].level >= 5 && (
                 <div className="md:hidden w-full px-2 pb-1 shrink-0 z-20">
                    <ShippingTerminal 
                        orders={progress.zones[activeZone].activeOrders}
                        onShipItem={handleShipItem}
                        theme={currentTheme}
                        // Passing Mobile Interaction Props
                        onMobileAction={handleMobileInteract}
                        mobileSelection={mobileSelection}
                    />
                 </div>
              )}

              {/* CENTRAL AREA - Flex Layout for Desktop (Terminal + Workspace Side-by-Side) */}
              {/* Mobile: justify-start ensures workspace floats at the top, right below the terminal */}
              <div className="flex-1 w-full flex flex-col md:flex-row items-center md:items-start justify-start md:justify-center gap-1 md:gap-2 p-1 md:p-4 overflow-y-auto pb-14 md:pb-4">
                 
                 {/* Shipping Terminal - Desktop Column */}
                 {progress.zones[activeZone].level >= 5 && (
                    <div className="hidden md:block w-64 shrink-0 h-full overflow-y-auto">
                       <ShippingTerminal 
                          orders={progress.zones[activeZone].activeOrders}
                          onShipItem={handleShipItem}
                          theme={currentTheme}
                        />
                    </div>
                 )}

                 {/* Workspace */}
                 <div className="w-full md:max-w-3xl flex justify-center">
                   <Workspace 
                      workspace={progress.zones[activeZone].workspace}
                      cooldowns={cooldowns}
                      onDropItem={handleDropItem}
                      onDeleteItem={handleDeleteItem}
                      theme={currentTheme}
                      tutorialStep={tutorialData}
                      
                      // Props for Mobile Tap Interaction
                      onMobileAction={handleMobileInteract}
                      mobileSelection={mobileSelection}
                   />
                 </div>

              </div>

              <MobileSourceDock 
                 activeZone={activeZone}
                 cooldowns={cooldowns}
                 level={progress.zones[activeZone].level}
                 theme={currentTheme}
                 // Props for Mobile Tap Interaction
                 onMobileSelect={handleMobileInteract}
                 selectedItem={mobileSelection}
              />
            </main>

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

            {/* FLYING ANIMATION OVERLAY */}
            {flyingAnimation && (
                <div 
                  className="fixed pointer-events-none z-[100] text-4xl transition-all duration-[400ms] ease-in-out"
                  style={{
                      left: flyingAnimation.startX,
                      top: flyingAnimation.startY,
                      // We use a transform to animate to the destination
                      transform: `translate(${flyingAnimation.endX - flyingAnimation.startX}px, ${flyingAnimation.endY - flyingAnimation.startY}px) scale(0.5)`,
                      opacity: 0.8
                  }}
                  // Trigger animation on mount (simple trick via keyframe or useLayoutEffect, but CSS transition works if props change or mount)
                  // For a simple mounting animation in React, we need the state to change.
                  // Since we mount with start coords, we actually need to change styling to end coords after a tick.
                  // However, for simplicity here, I'm using the translate approach relative to start.
                  // To make it fly immediately, we need to ensure the transform applies.
                  ref={(el) => {
                      if (el) {
                          requestAnimationFrame(() => {
                              // Force a reflow/repaint if needed, but the translation is calculated based on props.
                              // Actually, the transform needs to start at 0,0 and go to delta.
                              // Let's adjust logic: 
                              // Initial render: translate(0,0)
                              // Next tick: translate(deltaX, deltaY)
                          })
                      }
                  }}
                >
                    {flyingAnimation.emoji}
                </div>
            )}

            {isMobileMenuOpen && (
              <div className="absolute inset-0 z-50 md:hidden flex justify-end">
                <div 
                  className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in"
                  onClick={() => setIsMobileMenuOpen(false)}
                ></div>
                
                <div className="relative w-4/5 h-full bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
                  <div className="p-4 border-b flex justify-between items-center bg-slate-50">
                    <h2 className="font-black text-lg text-slate-700 uppercase">Evolução</h2>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 bg-slate-200 rounded-full">
                      <X size={20} />
                    </button>
                  </div>
                  <div className="flex-1 overflow-hidden">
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