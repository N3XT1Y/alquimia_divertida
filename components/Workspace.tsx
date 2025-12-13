import React, { useState, memo } from 'react';
import { ELEMENTS } from '../constants';
import { DragData, CooldownState, ThemeColors } from '../types';
import { Trash2, Plus } from 'lucide-react';
import TutorialTooltip from './TutorialTooltip';

interface Props {
  workspace: (string | null)[];
  cooldowns: CooldownState;
  onDropItem: (targetIndex: number, data: DragData) => void;
  onDeleteItem: (index: number) => void;
  theme: ThemeColors;
  tutorialStep: { text: string; targetSlot: number | null } | null;
  onMobileAction?: (type: 'SELECT' | 'PLACE', item: any, rect?: DOMRect) => void;
  mobileSelection?: { id: string, sourceType: string, sourceIndex?: number } | null;
}

const Workspace = memo(function Workspace({ workspace, cooldowns, onDropItem, onDeleteItem, theme, tutorialStep, onMobileAction, mobileSelection }: Props) {
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string, index: number) => {
    e.stopPropagation(); // Stop parent slot from interfering
    const data: DragData = { id, sourceType: 'WORKSPACE', sourceIndex: index };
    const json = JSON.stringify(data);
    e.dataTransfer.setData('application/json', json);
    e.dataTransfer.setData('text/plain', json);
    e.dataTransfer.effectAllowed = 'copyMove';
  };

  const handleDragEnter = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    e.stopPropagation();
    // Garante que o slot seja focado imediatamente ao entrar
    if (dragOverIndex !== idx) setDragOverIndex(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.stopPropagation();
    e.preventDefault(); 
    e.dataTransfer.dropEffect = 'copy'; 
    // Reforça o foco no slot caso eventos de child tenham limpado
    if (dragOverIndex !== idx) setDragOverIndex(idx);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // CORREÇÃO CRÍTICA MOBILE:
    // Verifica se o elemento para onde o arraste está indo (relatedTarget)
    // ainda está DENTRO deste slot. Se estiver (ex: ícone de mais, borda),
    // NÃO cancelamos o destaque (não fazemos setDragOverIndex(null)).
    if (e.relatedTarget && e.currentTarget.contains(e.relatedTarget as Node)) {
       return;
    }

    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.stopPropagation();
    e.preventDefault();
    setDragOverIndex(null);
    
    let data: DragData | null = null;
    
    try {
      const json = e.dataTransfer.getData('application/json');
      if (json) data = JSON.parse(json);
    } catch (err) { /* ignore */ }

    if (!data) {
       try {
         const text = e.dataTransfer.getData('text/plain');
         if (text) data = JSON.parse(text);
       } catch (err) { /* ignore */ }
    }

    if (data) {
      onDropItem(targetIndex, data);
    }
  };

  const handleSlotClick = (e: React.MouseEvent, index: number, itemId: string | null) => {
      // Only process click if onMobileAction is provided (Mobile Mode)
      if (!onMobileAction) return;

      const rect = e.currentTarget.getBoundingClientRect();

      // Case 1: We have a selection active
      if (mobileSelection) {
          // If clicking self (the selected workspace item), do nothing (deselect logic is handled by parent if needed, or repeated click confirms selection)
          // We let the parent handle the "Deselect" if user clicks same item again via SELECT type logic
          if (mobileSelection.sourceType === 'WORKSPACE' && mobileSelection.sourceIndex === index) {
               onMobileAction('SELECT', { id: itemId, sourceType: 'WORKSPACE', index, emoji: itemId ? ELEMENTS[itemId]?.emoji : '' }, rect);
          } else {
              // Clicking a different slot (empty or occupied) -> Place/Combine
              onMobileAction('PLACE', { index }, rect);
          }
      } 
      // Case 2: No selection -> Select item if present
      else if (itemId) {
          onMobileAction('SELECT', { id: itemId, sourceType: 'WORKSPACE', index, emoji: ELEMENTS[itemId]?.emoji }, rect);
      }
  };

  return (
    <div className="w-full flex flex-col items-center">
      
      <div className="mb-2 md:mb-4 text-center hidden md:block">
        <h2 className={`text-xl md:text-3xl font-black uppercase tracking-widest drop-shadow-sm ${theme.text}`}>Bancada</h2>
      </div>

      <div className={`w-full max-w-3xl ${theme.card} p-1 md:p-8 rounded-[1rem] md:rounded-[2rem] border-2 md:border-4 border-dashed ${theme.border} shadow-xl relative`}>
        
        {/* Tutorial Text */}
        {tutorialStep && tutorialStep.targetSlot !== null && (
             <div className="absolute -top-12 left-0 right-0 flex justify-center pointer-events-none z-50">
                 <TutorialTooltip text={tutorialStep.text} />
             </div>
        )}

        {/* 5x5 Grid on Mobile, 5x5 on Desktop */}
        <div className="grid grid-cols-5 gap-1 md:gap-4">
          {workspace.map((itemId, idx) => {
            const item = itemId ? ELEMENTS[itemId] : null;
            const isTarget = tutorialStep?.targetSlot === idx;
            const isHovered = dragOverIndex === idx;
            
            // Visual check if this specific slot contains the currently selected mobile item
            const isSelected = mobileSelection?.sourceType === 'WORKSPACE' && mobileSelection?.sourceIndex === idx;

            return (
              <div
                key={idx}
                // Wrapper handles Drop events (acts as the Grid Cell)
                onDragEnter={(e) => handleDragEnter(e, idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, idx)}
                onClick={(e) => handleSlotClick(e, idx, itemId)}
                className="relative aspect-square"
              >
                {/* LAYER 1: The Slot Visual (Background) - Always Z-0 */}
                <div className={`
                    absolute inset-0 rounded-lg md:rounded-2xl border-2 md:border-4 border-dashed transition-all z-0 flex items-center justify-center pointer-events-none
                    ${isHovered 
                        ? 'bg-blue-200 border-blue-400 scale-105 shadow-[0_0_15px_rgba(59,130,246,0.5)]' 
                        : isSelected
                            ? 'bg-yellow-100 border-yellow-400 ring-4 ring-yellow-400 z-10' // Highlight selected slot background
                            : `${theme.slot} ${theme.border}`
                    }
                    ${isTarget ? 'ring-4 ring-yellow-400 ring-offset-2 animate-pulse' : ''}
                `}>
                    {!item && (
                        <Plus className={`${theme.text} opacity-20 w-4 h-4 md:w-6 md:h-6`} strokeWidth={4} />
                    )}
                </div>

                {/* LAYER 2: The Item (Foreground) - Always Z-10 or higher */}
                {item && (
                    <div
                        draggable
                        onDragStart={(e) => handleDragStart(e, item.id, idx)}
                        className={`
                            absolute inset-0 m-[1px] md:m-1 z-10 rounded-md md:rounded-xl 
                            ${theme.card} border-b-2 md:border-b-8 border-r md:border-r-4 border-t md:border-t-2 border-l md:border-l-2 ${theme.border} 
                            shadow-sm flex flex-col items-center justify-center overflow-hidden
                            cursor-grab active:cursor-grabbing hover:scale-[1.03] active:scale-95 transition-transform touch-none select-none draggable-source
                            ${isSelected ? 'opacity-50 scale-95 grayscale' : ''} // Dim selected item visually to imply "picked up"
                        `}
                    >
                         <button 
                           onClick={(e) => { e.stopPropagation(); onDeleteItem(idx); }}
                           // onMouseDown stopPropagation é essencial para o botão não iniciar arraste no mobile
                           onMouseDown={(e) => e.stopPropagation()} 
                           onTouchStart={(e) => e.stopPropagation()}
                           className="absolute top-0 right-0 md:-top-1 md:-right-1 bg-red-500 text-white p-0.5 md:p-1 rounded-bl-lg md:rounded-full md:border-2 border-red-700 hover:scale-110 transition-transform z-30 shadow-sm cursor-pointer opacity-80 md:opacity-100"
                           title="Jogar fora"
                         >
                           <Trash2 className="w-2 h-2 md:w-3 md:h-3" strokeWidth={3} />
                         </button>

                        <div className="text-xl md:text-4xl pointer-events-none mb-0.5 md:mb-0 drop-shadow-sm">{item.emoji}</div>
                        
                        <div className="hidden md:block absolute bottom-0 px-1 md:px-2 py-0.5 bg-slate-800 text-white text-[6px] md:text-[9px] font-bold uppercase tracking-wide truncate w-full text-center border-t border-slate-600 pointer-events-none">
                          {item.name}
                        </div>
                    </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

export default Workspace;