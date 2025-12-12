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
    
    // Try JSON first
    try {
      const json = e.dataTransfer.getData('application/json');
      if (json) data = JSON.parse(json);
    } catch (err) { /* ignore */ }

    // Try Text/Plain fallback (common on mobile)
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
      
      <div className="mb-4 text-center">
        <h2 className={`text-2xl md:text-3xl font-black uppercase tracking-widest drop-shadow-sm ${theme.text}`}>Bancada</h2>
        <p className={`font-bold text-xs md:text-sm ${theme.card} px-3 py-1 rounded-full inline-block mt-1 border-2 border-dashed ${theme.border} opacity-70`}>
          Combine aqui!
        </p>
      </div>

      <div className={`w-full max-w-3xl ${theme.card} p-4 md:p-8 rounded-[2rem] border-4 border-dashed ${theme.border} shadow-xl relative`}>
        
        {/* Tutorial Text */}
        {tutorialStep && tutorialStep.targetSlot !== null && (
             <div className="absolute -top-12 left-0 right-0 flex justify-center pointer-events-none">
                 <TutorialTooltip text={tutorialStep.text} />
             </div>
        )}

        <div className="grid grid-cols-4 md:grid-cols-5 gap-3 md:gap-4">
          {workspace.map((itemId, idx) => {
            const item = itemId ? ELEMENTS[itemId] : null;
            const isTarget = tutorialStep?.targetSlot === idx;
            const isHovered = dragOverIndex === idx;

            return (
              <div
                key={idx}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, idx)}
                draggable={!!item}
                onDragStart={(e) => item && handleDragStart(e, item.id, idx)}
                className={`
                  relative aspect-square rounded-2xl flex flex-col items-center justify-center transition-all touch-none select-none draggable-source
                  ${item 
                    ? `${theme.card} border-b-4 md:border-b-8 border-r-2 md:border-r-4 border-t-2 border-l-2 ${theme.border} cursor-grab active:cursor-grabbing hover:scale-105 active:scale-95 shadow-sm` 
                    : `${theme.slot} border-4 border-dashed ${theme.border}`
                  }
                  ${isHovered ? 'bg-blue-200 border-blue-400 scale-105 z-10' : ''}
                  ${isTarget ? 'ring-4 ring-yellow-400 ring-offset-4 z-10 animate-pulse' : ''}
                `}
              >
                {item ? (
                  <>
                     <button 
                       onClick={(e) => { e.stopPropagation(); onDeleteItem(idx); }}
                       className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full border-2 border-red-700 hover:scale-110 transition-transform z-20 shadow-sm cursor-pointer"
                       title="Jogar fora"
                     >
                       <Trash2 className="w-3 h-3" strokeWidth={3} />
                     </button>

                    <div className="text-2xl md:text-4xl pointer-events-none">{item.emoji}</div>
                    <div className="absolute -bottom-2 md:-bottom-3 px-1 md:px-2 py-0.5 bg-slate-800 text-white rounded-md text-[8px] md:text-[9px] font-bold uppercase tracking-wide truncate max-w-[120%] shadow-sm border border-slate-600 pointer-events-none">
                      {item.name}
                    </div>
                  </>
                ) : (
                  <Plus className={`${theme.text} opacity-20 w-6 h-6 pointer-events-none`} strokeWidth={4} />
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