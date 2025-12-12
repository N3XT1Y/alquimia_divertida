import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ELEMENTS, LEVELS, THEMES, TUTORIAL_STEPS } from './constants';
import { PlayerProgress, CooldownState, DragData, ThemeId, ShippingOrder } from './types';
import { calculateXP, findRecipe, getUpdatedCooldowns, getSlotCount, getXPForNextLevel, generateSingleOrder, applyPartialCooldownReset } from './services/gameLogic';
import { supabase } from './services/supabaseClient';
import PrimarySidebar from './components/PrimarySidebar';
import Workspace from './components/Workspace';
import ShippingTerminal from './components/ShippingTerminal';
import StatusPanel from './components/StatusPanel';
import Login from './components/Login';
import ProfileModal from './components/ProfileModal';
import CommunityModal from './components/CommunityModal';
import { Loader2 } from 'lucide-react';

const INITIAL_STATE: PlayerProgress = {
  userId: 'Visitante',
  level: 1,
  currentPD: 0,
  totalPD: 0,
  knownRecipes: [], 
  workspace: Array(4).fill(null),
  dailyUsage: {},
  lastReset: Date.now(),
  tutorialStep: 1, 
  theme: 'default',
  activeOrders: []
};

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<PlayerProgress>(INITIAL_STATE);
  const [cooldowns, setCooldowns] = useState<CooldownState>({});
  const [feedbackMessage, setFeedbackMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCommunityOpen, setIsCommunityOpen] = useState(false);
  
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
        // Parse JSON fields
        const loadedProgress: PlayerProgress = {
            userId: data.username || 'Alquimista',
            level: data.level || 1,
            currentPD: data.current_pd || 0,
            totalPD: data.total_pd || 0,
            knownRecipes: data.known_recipes || [],
            workspace: data.workspace || Array(4).fill(null),
            dailyUsage: data.daily_usage || {},
            lastReset: data.last_reset || Date.now(),
            tutorialStep: data.tutorial_step || 1,
            theme: (data.theme as ThemeId) || 'default',
            activeOrders: [] 
        };

        // Ensure workspace is correct size based on level immediately
        const targetSlots = getSlotCount(loadedProgress.level);
        if (loadedProgress.workspace.length < targetSlots) {
             const diff = targetSlots - loadedProgress.workspace.length;
             loadedProgress.workspace = [...loadedProgress.workspace, ...Array(diff).fill(null)];
        }

        // Check daily reset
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

  // Auto-Save to Supabase
  useEffect(() => {
    if (!session || loading) return;

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      const updates = {
        id: session.user.id,
        username: progress.userId,
        level: progress.level,
        current_pd: progress.currentPD,
        total_pd: progress.totalPD,
        known_recipes: progress.knownRecipes,
        workspace: progress.workspace,
        daily_usage: progress.dailyUsage,
        last_reset: progress.lastReset,
        tutorial_step: progress.tutorialStep,
        theme: progress.theme,
        updated_at: new Date()
      };

      const { error } = await supabase.from('profiles').upsert(updates);
      if (error) console.error('Error saving progress:', error);
    }, 2000);

    return () => clearTimeout(saveTimeoutRef.current);
  }, [progress, session]);


  // Game Loop (Orders)
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        // Logistics unlock check
        if (prev.level < 5) {
            if (prev.activeOrders.length > 0) return { ...prev, activeOrders: [] };
            return prev;
        }

        const now = Date.now();
        const activeOrders = prev.activeOrders;
        let changed = false;

        // Cleanup expired
        const unexpiredOrders = activeOrders.filter(o => now <= o.expiresAt);
        if (unexpiredOrders.length !== activeOrders.length) changed = true;
        
        // Spawn Logic (Only spawn if we have space and luck)
        if (unexpiredOrders.length < 2 && Math.random() < 0.05) {
             const newOrder = generateSingleOrder(prev.level, prev.knownRecipes);
             unexpiredOrders.push(newOrder);
             changed = true;
        }

        return changed ? { ...prev, activeOrders: unexpiredOrders } : prev;
      });
    }, 1000); 
    return () => clearInterval(interval);
  }, [session]);

  const handleLoginSuccess = () => {
      // Session handled by auth listener
  };

  const handleLogout = async () => {
      await supabase.auth.signOut();
      setSession(null);
      setProgress(INITIAL_STATE);
  };

  const updateProfile = (name: string, theme: ThemeId) => {
    setProgress(prev => ({ ...prev, userId: name, theme: theme }));
    setIsProfileOpen(false);
  };

  const showFeedback = useCallback((text: string, type: 'success' | 'error' | 'info') => {
    setFeedbackMessage({ text, type });
    setTimeout(() => setFeedbackMessage(null), 2500);
  }, []);

  // --- CORE HELPER: Level & XP Logic ---
  const applyExperienceAndCheckLevel = (
    currentProgress: PlayerProgress, 
    xpAmount: number, 
    newWorkspaceOverride?: (string | null)[]
  ) => {
    let newPD = currentProgress.currentPD + xpAmount;
    let newLevel = currentProgress.level;
    let leveledUp = false;

    // Level Up Loop
    while (true) {
        const reqXP = getXPForNextLevel(newLevel);
        if (newPD >= reqXP && newLevel < LEVELS.MAX_LEVEL) {
            newPD -= reqXP;
            newLevel++;
            leveledUp = true;
        } else {
            break;
        }
    }

    if (leveledUp) showFeedback(`Nível ${newLevel} Alcançado!`, 'success');

    // Handle Workspace Resize
    let updatedWorkspace = newWorkspaceOverride ? [...newWorkspaceOverride] : [...currentProgress.workspace];
    const targetSlots = getSlotCount(newLevel);
    
    if (targetSlots > updatedWorkspace.length) {
        const diff = targetSlots - updatedWorkspace.length;
        updatedWorkspace = [...updatedWorkspace, ...Array(diff).fill(null)];
    }

    return {
        ...currentProgress,
        level: newLevel,
        currentPD: newPD,
        totalPD: currentProgress.totalPD + xpAmount,
        workspace: updatedWorkspace
    };
  };

  // --- ACTIONS ---

  const handleShipItem = (orderId: string, itemId: string) => {
    setProgress(prev => {
      const order = prev.activeOrders.find(o => o.id === orderId);
      if (!order) return prev;

      // 1. Rewards & Cooldowns
      const xpGained = order.rewardPD;
      setCooldowns(prevCD => applyPartialCooldownReset(prevCD));
      showFeedback(`Entrega Realizada! +${xpGained} PD`, 'success');

      // 2. Remove Item from Workspace
      const workspaceCopy = [...prev.workspace];
      const slotIndex = workspaceCopy.indexOf(itemId);
      if (slotIndex !== -1) workspaceCopy[slotIndex] = null;

      // 3. Apply XP & Level Logic (Centralized)
      const updatedProgress = applyExperienceAndCheckLevel(prev, xpGained, workspaceCopy);

      // 4. Remove Order
      return {
        ...updatedProgress,
        activeOrders: prev.activeOrders.filter(o => o.id !== orderId)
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
    const { id, sourceType, sourceIndex } = data;
    const now = Date.now();

    if (!ELEMENTS[id]) return; 

    if (sourceType === 'SIDEBAR' && (cooldowns[id] || 0) > now) {
      showFeedback(`${ELEMENTS[id].name} está descansando!`, 'error');
      return;
    }

    const currentWorkspace = [...progress.workspace];
    const targetItem = currentWorkspace[targetIndex];
    let actionType: 'DROP_SIDEBAR' | 'COMBINE' | 'MOVE' = 'MOVE';
    let success = false;

    // Case 1: Empty Slot (Move or Create)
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
      
      setProgress(prev => ({ ...prev, workspace: currentWorkspace }));
      checkTutorialProgress(actionType as any, id, targetIndex, success);
      return;
    }

    // Case 2: Combine
    if (sourceType === 'WORKSPACE' && sourceIndex === targetIndex) return; // Drop on self

    const ingredientA = id;
    const ingredientB = targetItem;
    actionType = 'COMBINE';

    const { newCooldowns, newUsage } = getUpdatedCooldowns(cooldowns, progress.dailyUsage, [ingredientA, ingredientB], progress.level);
    
    const resultId = findRecipe([ingredientA, ingredientB], progress.knownRecipes);

    if (resultId) {
      // Successful Combination
      if (sourceType === 'WORKSPACE' && sourceIndex !== undefined) {
        currentWorkspace[sourceIndex] = null;
      }
      currentWorkspace[targetIndex] = resultId;
      success = true;

      const isNew = !progress.knownRecipes.includes(resultId);
      const resultElement = ELEMENTS[resultId];
      let xpGained = isNew ? calculateXP(resultElement.tier) : 0;
      
      if (isNew) showFeedback(`Nova Descoberta: ${resultElement.name}!`, 'success');
      
      // Update Cooldowns immediately
      setCooldowns(newCooldowns);

      // Apply XP & Level Logic (Centralized)
      setProgress(prev => {
          const baseUpdate = applyExperienceAndCheckLevel(prev, xpGained, currentWorkspace);
          return {
              ...baseUpdate,
              knownRecipes: isNew ? [...prev.knownRecipes, resultId] : prev.knownRecipes,
              dailyUsage: newUsage
          };
      });

    } else {
      // Failed Combination
      setCooldowns(newCooldowns);
      showFeedback("Combinação falhou.", 'error');
      setProgress(prev => ({ ...prev, dailyUsage: newUsage }));
    }
    
    checkTutorialProgress('COMBINE', null, targetIndex, success);
  };

  const handleDeleteItem = (index: number) => {
    const newWorkspace = [...progress.workspace];
    newWorkspace[index] = null;
    setProgress(prev => ({ ...prev, workspace: newWorkspace }));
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
  const tutorialData = progress.tutorialStep < 99 ? TUTORIAL_STEPS[progress.tutorialStep as keyof typeof TUTORIAL_STEPS] : null;

  return (
    <div className={`h-full ${currentTheme.bg} text-slate-700 flex flex-col font-sans overflow-hidden`}>
      <StatusPanel 
        progress={progress} 
        theme={currentTheme}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenCommunity={() => setIsCommunityOpen(true)}
      />

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        <main className={`flex-1 flex flex-col relative ${currentTheme.bg} [background-image:radial-gradient(rgba(0,0,0,0.1)_1px,transparent_1px)] [background-size:16px_16px] overflow-hidden`}>
          
          {progress.level >= 5 && (
            <div className="absolute top-2 left-2 z-40 pointer-events-none">
               <ShippingTerminal 
                  orders={progress.activeOrders}
                  onShipItem={handleShipItem}
                  theme={currentTheme}
                />
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center pt-16">
             <Workspace 
              workspace={progress.workspace}
              cooldowns={cooldowns}
              onDropItem={handleDropItem}
              onDeleteItem={handleDeleteItem}
              theme={currentTheme}
              tutorialStep={tutorialData}
            />
          </div>
        </main>

        <div className="h-[35vh] md:h-full md:w-80 border-t-4 md:border-t-0 md:border-l-4 border-slate-300 z-30 shrink-0">
           <PrimarySidebar 
            knownRecipes={progress.knownRecipes} 
            cooldowns={cooldowns} 
            theme={currentTheme}
            tutorialHighlight={tutorialData ? (tutorialData as any).targetElement : null}
            level={progress.level}
          />
        </div>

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
        />
      )}
    </div>
  );
}