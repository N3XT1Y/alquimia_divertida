import React, { memo, useEffect, useState } from 'react';
import { ELEMENTS } from '../constants';
import { CooldownState, DragData, ThemeColors } from '../types';
import { Lock, BookOpen } from 'lucide-react';

interface Props {
  knownRecipes: string[];
  cooldowns: CooldownState;
  theme: ThemeColors;
  tutorialHighlight?: string | null;
  level: number;
}

// Lineages definition hardcoded based on RECIPES in constants.ts for visual tree
const LINEAGES = {
  water: ['water', 'puddle', 'lake', 'ocean', 'primordial_life', 'dna', 'consciousness', 'npc'],
  fire: ['fire', 'heat', 'flame', 'thermal_energy', 'electricity', 'circuit', 'chip', 'neural_net'],
  earth: ['earth', 'stone', 'rock', 'mountain', 'crystal', 'crystal_core', 'quantum_core', 'game_engine'],
  air: ['air', 'wind', 'whirlwind', 'hurricane', 'wave', 'signal', 'network', 'virtual_world'],
  light: ['light', 'shine', 'light_ray', 'light_beam', 'prism', 'screen', 'graphics_engine', 'simulated_reality'],
  darkness: ['darkness', 'gloom', 'dense_shadow', 'vacuum', 'black_hole', 'quantum_logic', 'simple_ai', 'multiverse'],
};

const PrimarySidebar = memo(function PrimarySidebar({ knownRecipes, cooldowns, theme, tutorialHighlight, level }: Props) {
  const [, setTick] = useState(0); 
  const [activeTab, setActiveTab] = useState<keyof typeof LINEAGES>('water');

  // Internal timer to update visual countdowns
  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const now = Date.now();

  const primaries = [
    { ...ELEMENTS['water'], unlockLevel: 1 },
    { ...ELEMENTS['fire'], unlockLevel: 3 },
    { ...ELEMENTS['earth'], unlockLevel: 4 },
    { ...ELEMENTS['air'], unlockLevel: 5 },
    { ...ELEMENTS['light'], unlockLevel: 8 },
    { ...ELEMENTS['darkness'], unlockLevel: 12 },
  ];

  const handleDragStart = (e: React.DragEvent, id: string) => {
    const data: DragData = { id, sourceType: 'SIDEBAR' };
    const json = JSON.stringify(data);
    e.dataTransfer.setData('application/json', json);
    e.dataTransfer.setData('text/plain', json);
    e.dataTransfer.effectAllowed = 'copyMove'; 
  };

  return (
    <aside className={`w-full md:w-80 h-[35vh] md:h-full ${theme.sidebar} border-t-4 md:border-t-0 md:border-l-4 ${theme.border} flex flex-col shadow-xl z-20`}>
      
      {/* 1. Primary Sources Area (Infinite) */}
      <div className={`p-4 ${theme.bg} border-b-4 border-dashed ${theme.border}`}>
        <h2 className={`text-[10px] md:text-sm font-black opacity-50 mb-2 uppercase tracking-widest text-center flex items-center justify-center gap-2 ${theme.text}`}>
           Fontes Infinitas
        </h2>
        <div className="flex md:grid md:grid-cols-3 gap-3 overflow-x-auto md:overflow-visible pb-2 md:pb-0 px-1 scrollbar-hide">
          {primaries.map((el) => {
            const isLocked = level < el.unlockLevel;
            const cdEnd = cooldowns[el.id] || 0;
            const isOnCooldown = cdEnd > now && !isLocked;
            const timeLeft = Math.max(0, Math.ceil((cdEnd - now) / 1000));
            const isHighlighted = tutorialHighlight === el.id;

            return (
              <div
                key={el.id}
                draggable={!isOnCooldown && !isLocked}
                onDragStart={(e) => !isLocked && handleDragStart(e, el.id)}
                className={`
                  relative flex-shrink-0 w-16 h-16 md:w-auto md:h-auto aspect-square rounded-2xl flex flex-col items-center justify-center transition-all select-none touch-none draggable-source
                  ${isLocked
                    ? `bg-slate-200 border-2 ${theme.border} opacity-50 cursor-not-allowed grayscale`
                    : isOnCooldown 
                      ? `bg-slate-100 border-2 ${theme.border} opacity-60 cursor-not-allowed` 
                      : `${theme.card} border-b-4 border-r-2 border-t-2 border-l-2 ${theme.border} hover:-translate-y-1 hover:border-b-8 cursor-grab active:cursor-grabbing`
                  }
                  ${isHighlighted ? 'ring-4 ring-yellow-400 ring-offset-2 animate-pulse z-30' : ''}
                `}
              >
                 {isLocked ? (
                   <>
                     <Lock className="w-6 h-6 md:w-8 md:h-8 mb-1 opacity-50" />
                     <span className="text-[10px] font-bold uppercase opacity-60">Nv. {el.unlockLevel}</span>
                   </>
                 ) : (
                   <>
                    {isOnCooldown && (
                      <div className="absolute inset-0 bg-white/50 rounded-2xl flex items-center justify-center z-10 font-black text-slate-600 text-lg">
                        {timeLeft}
                      </div>
                    )}
                    <div className="text-3xl md:text-4xl mb-1 drop-shadow-sm">{el.emoji}</div>
                    <span className={`text-[10px] font-bold uppercase hidden md:block opacity-60 ${theme.text}`}>{el.name}</span>
                   </>
                 )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Grimório Evolutivo (The "Tree") */}
      <div className={`flex-1 flex flex-col overflow-hidden ${theme.bg} bg-opacity-50`}>
        
        {/* Tabs */}
        <div className={`flex items-center overflow-x-auto ${theme.sidebar} border-b-2 ${theme.border}`}>
           {primaries.map(p => {
             const isLocked = level < p.unlockLevel;
             const isActive = activeTab === p.id;
             return (
               <button
                 key={p.id}
                 disabled={isLocked}
                 onClick={() => setActiveTab(p.id as keyof typeof LINEAGES)}
                 className={`
                    flex-1 py-3 px-2 flex justify-center items-center border-b-4 transition-all min-w-[50px]
                    ${isActive ? `border-current ${theme.text} bg-black/5` : 'border-transparent opacity-50 hover:opacity-100'}
                    ${isLocked ? 'grayscale opacity-20 cursor-not-allowed' : ''}
                 `}
               >
                 <span className="text-xl">{p.emoji}</span>
               </button>
             )
           })}
        </div>

        {/* Tree Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
           <div className="flex flex-col items-center">
              <h3 className={`text-xs font-black uppercase tracking-widest opacity-60 mb-4 ${theme.text} flex items-center gap-2`}>
                <BookOpen size={14} /> Evolução: {ELEMENTS[activeTab].name}
              </h3>
              
              <div className="relative flex flex-col items-center gap-6 w-full max-w-[200px]">
                 {/* Vertical Line Background */}
                 <div className={`absolute top-0 bottom-0 w-1 ${theme.border} border-dashed opacity-30 left-1/2 -translate-x-1/2 z-0`}></div>

                 {LINEAGES[activeTab].map((itemId, index) => {
                   // Unlock logic: 
                   // Base elements are unlocked by Level.
                   // Derived elements are unlocked if in knownRecipes.
                   const isBase = index === 0;
                   const isUnlocked = isBase ? true : knownRecipes.includes(itemId);
                   const item = ELEMENTS[itemId];

                   return (
                     <div key={itemId} className="relative z-10 w-full">
                       <div className={`
                          flex items-center gap-3 p-2 rounded-xl border-2 transition-all
                          ${isUnlocked 
                             ? `${theme.card} ${theme.border} shadow-sm` 
                             : `bg-slate-200 border-slate-300 border-dashed opacity-70`
                          }
                       `}>
                          <div className={`
                             w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0
                             ${isUnlocked ? `${theme.bg} border ${theme.border}` : 'bg-slate-300'}
                          `}>
                             {isUnlocked ? item.emoji : <Lock size={14} className="opacity-40"/>}
                          </div>
                          
                          <div className="min-w-0 flex-1">
                             {isUnlocked ? (
                               <>
                                 <div className={`text-xs font-black ${theme.text}`}>{item.name}</div>
                                 <div className="text-[9px] font-bold opacity-60 uppercase">Tier {item.tier}</div>
                               </>
                             ) : (
                               <div className="text-xs font-black opacity-40 uppercase tracking-widest">???</div>
                             )}
                          </div>
                       </div>
                     </div>
                   );
                 })}
              </div>
              
              <div className={`mt-8 text-[10px] text-center max-w-[200px] opacity-50 font-bold ${theme.text}`}>
                 Combine {ELEMENTS[activeTab].name} com si mesmo para evoluir para o próximo nível.
              </div>
           </div>
        </div>
      </div>

    </aside>
  );
});

export default PrimarySidebar;