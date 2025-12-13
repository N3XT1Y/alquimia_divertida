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
}

const Workspace = memo(function Workspace({ workspace, cooldowns, onDropItem, onDeleteItem, theme, tutorialStep }: Props) {
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string, index: number) => {
    e.stopPropagation(); // Stop parent slot from interfering
    const data: DragData = { id, sourceType: 'WORKSPACE', sourceIndex: index };
    const json = JSON.stringify(data);
    e.dataTransfer.setData('application/json', json);
    e.dataTransfer.setData('text/plain', json);
    e.dataTransfer.effectAllowed = 'copyMove';
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.stopPropagation();
    e.preventDefault(); 
    e.dataTransfer.dropEffect = 'copy'; 
    if (dragOverIndex !== idx) setDragOverIndex(idx);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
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

  return (
    <div className="w-full flex flex-col items-center">
      
      <div className="mb-2 md:mb-4 text-center">
        <h2 className={`text-xl md:text-3xl font-black uppercase tracking-widest drop-shadow-sm ${theme.text}`}>Bancada</h2>
      </div>

      <div className={`w-full max-w-3xl ${theme.card} p-3 md:p-8 rounded-[1.5rem] md:rounded-[2rem] border-4 border-dashed ${theme.border} shadow-xl relative`}>
        
        {/* Tutorial Text */}
        {tutorialStep && tutorialStep.targetSlot !== null && (
             <div className="absolute -top-12 left-0 right-0 flex justify-center pointer-events-none z-50">
                 <TutorialTooltip text={tutorialStep.text} />
             </div>
        )}

        <div className="grid grid-cols-4 md:grid-cols-5 gap-2 md:gap-4">
          {workspace.map((itemId, idx) => {
            const item = itemId ? ELEMENTS[itemId] : null;
            const isTarget = tutorialStep?.targetSlot === idx;
            const isHovered = dragOverIndex === idx;

            return (
              <div
                key={idx}
                // Wrapper handles Drop events (acts as the Grid Cell)
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, idx)}
                className="relative aspect-square"
              >
                {/* LAYER 1: The Slot Visual (Background) - Always Z-0 */}
                <div className={`
                    absolute inset-0 rounded-xl md:rounded-2xl border-2 md:border-4 border-dashed transition-all z-0 flex items-center justify-center
                    ${isHovered ? 'bg-blue-200 border-blue-400 scale-105' : `${theme.slot} ${theme.border}`}
                    ${isTarget ? 'ring-4 ring-yellow-400 ring-offset-2 animate-pulse' : ''}
                `}>
                    {!item && (
                        <Plus className={`${theme.text} opacity-20 w-4 h-4 md:w-6 md:h-6 pointer-events-none`} strokeWidth={4} />
                    )}
                </div>

                {/* LAYER 2: The Item (Foreground) - Always Z-10 or higher */}
                {item && (
                    <div
                        draggable
                        onDragStart={(e) => handleDragStart(e, item.id, idx)}
                        className={`
                            absolute inset-0 m-0.5 md:m-1 z-10 rounded-lg md:rounded-xl 
                            ${theme.card} border-b-4 md:border-b-8 border-r-2 md:border-r-4 border-t-2 border-l-2 ${theme.border} 
                            shadow-sm flex flex-col items-center justify-center overflow-hidden
                            cursor-grab active:cursor-grabbing hover:scale-[1.03] active:scale-95 transition-transform touch-none select-none draggable-source
                        `}
                    >
                         <button 
                           onClick={(e) => { e.stopPropagation(); onDeleteItem(idx); }}
                           className="absolute -top-1 -right-1 md:-top-1 md:-right-1 bg-red-500 text-white p-0.5 md:p-1 rounded-full border-2 border-red-700 hover:scale-110 transition-transform z-30 shadow-sm cursor-pointer"
                           title="Jogar fora"
                           onMouseDown={(e) => e.stopPropagation()} // Prevent drag start on delete
                         >
                           <Trash2 className="w-2 h-2 md:w-3 md:h-3" strokeWidth={3} />
                         </button>

                        <div className="text-xl md:text-4xl pointer-events-none mb-0.5 md:mb-0 drop-shadow-sm">{item.emoji}</div>
                        
                        <div className="absolute bottom-0 px-1 md:px-2 py-0.5 bg-slate-800 text-white text-[6px] md:text-[9px] font-bold uppercase tracking-wide truncate w-full text-center border-t border-slate-600 pointer-events-none">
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