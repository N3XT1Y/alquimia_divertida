import React from 'react';
import { ELEMENTS, ZONE_LINEAGES } from '../constants';
import { CooldownState, DragData, ThemeColors, ZoneId } from '../types';
import { Lock } from 'lucide-react';

interface Props {
  activeZone: ZoneId;
  cooldowns: CooldownState;
  level: number;
  theme: ThemeColors;
}

export default function MobileSourceDock({ activeZone, cooldowns, level, theme }: Props) {
  const lineages = ZONE_LINEAGES[activeZone];
  const rootIds = Object.keys(lineages);
  const now = Date.now();

  // Unified unlock logic for ALL zones:
  // Index 0: Lvl 1, Index 1: Lvl 3, Index 2: Lvl 4, Index 3: Lvl 5, Index 4: Lvl 8, Index 5: Lvl 12
  const UNLOCK_THRESHOLDS = [1, 3, 4, 5, 8, 12];

  const primaries = rootIds.map((id, index) => {
    const el = ELEMENTS[id];
    const unlockLvl = UNLOCK_THRESHOLDS[index] || 1;
    return { ...el, unlockLevel: unlockLvl };
  });

  const handleDragStart = (e: React.DragEvent, id: string) => {
    const data: DragData = { id, sourceType: 'SIDEBAR' };
    const json = JSON.stringify(data);
    e.dataTransfer.setData('application/json', json);
    e.dataTransfer.setData('text/plain', json);
    e.dataTransfer.effectAllowed = 'copyMove'; 
  };

  return (
    <div className={`
      md:hidden fixed bottom-0 left-0 right-0 z-40 
      ${theme.bg} border-t-4 ${theme.border} 
      pb-safe-area pt-2 px-2 shadow-[0_-10px_40px_rgba(0,0,0,0.1)]
    `}>
      <div className="grid grid-cols-3 gap-2 pb-2">
        {primaries.map((el) => {
          const isLocked = level < el.unlockLevel;
          const cdEnd = cooldowns[el.id] || 0;
          const isOnCooldown = cdEnd > now && !isLocked;

          return (
            <div
              key={el.id}
              draggable={!isOnCooldown && !isLocked}
              onDragStart={(e) => !isLocked && handleDragStart(e, el.id)}
              className={`
                relative h-16 rounded-xl flex items-center justify-center transition-all select-none touch-none draggable-source
                ${isLocked
                  ? `bg-slate-200 border-2 ${theme.border} opacity-50`
                  : isOnCooldown 
                    ? `bg-slate-100 border-2 ${theme.border} opacity-60` 
                    : `${theme.card} border-b-4 border-2 ${theme.border} active:scale-95`
                }
              `}
            >
               {isLocked ? (
                 <div className="flex flex-col items-center">
                   <Lock size={16} className="opacity-40 mb-1" />
                   <span className="text-[9px] font-black opacity-40">NV {el.unlockLevel}</span>
                 </div>
               ) : (
                 <>
                  <div className="text-3xl drop-shadow-sm">{el.emoji}</div>
                  <span className={`absolute bottom-0.5 right-1 text-[8px] font-bold opacity-60 uppercase ${theme.text}`}>{el.name}</span>
                 </>
               )}
            </div>
          );
        })}
      </div>
    </div>
  );
}