import React from 'react';
import { ELEMENTS, ZONE_LINEAGES } from '../constants';
import { CooldownState, DragData, ThemeColors, ZoneId } from '../types';
import { Lock } from 'lucide-react';

interface Props {
  activeZone: ZoneId;
  cooldowns: CooldownState;
  level: number;
  theme: ThemeColors;
  onMobileSelect?: (type: 'SELECT', item: { id: string, sourceType: 'SIDEBAR', emoji: string }, rect: DOMRect) => void;
  selectedItem?: { id: string, sourceType: string } | null;
}

export default function MobileSourceDock({ activeZone, cooldowns, level, theme, onMobileSelect, selectedItem }: Props) {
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

  const handleClick = (e: React.MouseEvent, el: typeof primaries[0], isLocked: boolean, isOnCooldown: boolean) => {
     if (isLocked || isOnCooldown) return;
     if (onMobileSelect) {
         const rect = e.currentTarget.getBoundingClientRect();
         onMobileSelect('SELECT', { id: el.id, sourceType: 'SIDEBAR', emoji: el.emoji }, rect);
     }
  };

  return (
    <div className={`
      md:hidden fixed bottom-0 left-0 right-0 z-40 
      ${theme.bg} border-t-2 ${theme.border} 
      pb-safe-area pt-1 px-1 shadow-[0_-10px_40px_rgba(0,0,0,0.1)]
    `}>
      {/* Changed to grid-cols-6 to fit all in one row, reducing vertical height significantly */}
      <div className="grid grid-cols-6 gap-1 pb-1">
        {primaries.map((el) => {
          const isLocked = level < el.unlockLevel;
          const cdEnd = cooldowns[el.id] || 0;
          const isOnCooldown = cdEnd > now && !isLocked;
          const isSelected = selectedItem?.id === el.id && selectedItem?.sourceType === 'SIDEBAR';

          return (
            <div
              key={el.id}
              draggable={!isOnCooldown && !isLocked}
              onDragStart={(e) => !isLocked && handleDragStart(e, el.id)}
              onClick={(e) => handleClick(e, el, isLocked, isOnCooldown)}
              className={`
                relative h-11 rounded-lg flex items-center justify-center transition-all select-none touch-none draggable-source
                ${isLocked
                  ? `bg-slate-200 border ${theme.border} opacity-50`
                  : isOnCooldown 
                    ? `bg-slate-100 border ${theme.border} opacity-60` 
                    : `${theme.card} border-b-2 border ${theme.border} active:scale-95`
                }
                ${isSelected ? 'ring-4 ring-yellow-400 z-10 scale-110' : ''}
              `}
            >
               {isLocked ? (
                 <div className="flex flex-col items-center justify-center h-full">
                   <Lock size={12} className="opacity-40" />
                   <span className="text-[7px] font-black opacity-40 leading-none mt-0.5">NV {el.unlockLevel}</span>
                 </div>
               ) : (
                 <>
                  <div className="text-xl drop-shadow-sm mb-1">{el.emoji}</div>
                  <span className={`absolute bottom-0.5 w-full text-center text-[6px] font-bold opacity-70 uppercase truncate px-0.5 ${theme.text} leading-none`}>{el.name}</span>
                 </>
               )}
            </div>
          );
        })}
      </div>
    </div>
  );
}