import React from 'react';
import { PlayerProgress, ThemeColors } from '../types';
import { getXPForNextLevel } from '../services/gameLogic';
import { Star, Lock, Unlock, UserCircle2, Trophy } from 'lucide-react';

interface Props {
  progress: PlayerProgress;
  theme: ThemeColors;
  onOpenProfile: () => void;
  onOpenCommunity: () => void;
}

const PHASES = [
  { level: 1, name: "I. Matéria" },
  { level: 6, name: "II. Química" },
  { level: 11, name: "III. Metais" },
  { level: 16, name: "IV. Energia" },
  { level: 21, name: "V. Eletrônicos" },
  { level: 26, name: "VI. Biologia" },
  { level: 31, name: "VII. Automação" },
  { level: 36, name: "VIII. Códigos" },
  { level: 41, name: "IX. Criação" },
  { level: 46, name: "X. Final" },
];

export default function StatusPanel({ progress, theme, onOpenProfile, onOpenCommunity }: Props) {
  const currentPhase = PHASES.slice().reverse().find(p => progress.level >= p.level) || PHASES[0];
  const nextPhase = PHASES.find(p => p.level > progress.level);

  // Dynamic PD requirement calculation
  const pdForNext = getXPForNextLevel(progress.level);
  const progressPct = Math.min(100, (progress.currentPD / pdForNext) * 100);

  return (
    <div className={`w-full ${theme.card} border-b-4 ${theme.border} p-3 shadow-sm z-30 sticky top-0 transition-colors duration-500`}>
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 md:gap-3">
        
        {/* User Group Buttons */}
        <div className="flex gap-2 shrink-0">
          
          {/* Profile Button */}
          <button 
            onClick={onOpenProfile}
            className={`flex items-center gap-2 md:gap-3 w-auto ${theme.bg} px-2 md:px-3 py-2 rounded-2xl border-2 ${theme.border} hover:brightness-95 transition-all active:scale-95`}
          >
            <div className="relative flex-shrink-0">
               <div className="w-8 h-8 md:w-10 md:h-10 bg-yellow-400 rounded-xl border-2 border-yellow-600 flex items-center justify-center text-white font-black text-sm md:text-lg shadow-[2px_2px_0_0_rgba(202,138,4,1)] transform -rotate-2">
                  {progress.level}
              </div>
            </div>
            <div className="text-left block"> 
              <h1 className={`${theme.text} font-black text-xs md:text-sm flex items-center gap-1 max-w-[80px] md:max-w-[150px] truncate`}>
                {progress.userId} <UserCircle2 size={14} className="opacity-50 flex-shrink-0 hidden md:block" />
              </h1>
              <span className={`${theme.text} opacity-60 text-[8px] md:text-[10px] font-black uppercase tracking-wider block`}>{currentPhase.name}</span>
            </div>
          </button>

          {/* Community Button */}
          <button
             onClick={onOpenCommunity}
             className={`${theme.bg} w-10 md:w-14 rounded-2xl border-2 ${theme.border} flex items-center justify-center text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50 transition-all active:scale-95`}
             title="Comunidade"
          >
             <Trophy size={20} strokeWidth={3} className="md:w-6 md:h-6" />
          </button>

        </div>

        {/* XP Bar */}
        <div className="flex-1 max-w-md mx-auto px-2 md:px-6">
          <div className={`flex justify-between text-[8px] md:text-[10px] font-black opacity-60 mb-1 px-1 uppercase tracking-wider ${theme.text}`}>
            <span className="flex items-center gap-1"><Star size={10} className="fill-current"/> {progress.currentPD} PD</span>
            <span>Próximo: {pdForNext} PD</span>
          </div>
          <div className={`w-full h-4 md:h-6 ${theme.bg} rounded-full overflow-hidden border-2 ${theme.border} relative`}>
             <div className="absolute inset-0 opacity-10 bg-[length:10px_10px] bg-[repeating-linear-gradient(45deg,#000_0,#000_1px,transparent_0,transparent_50%)]"></div>
            <div 
              className={`h-full ${theme.accent.split(' ')[0]} border-r-4 ${theme.accent.split(' ')[1]} transition-all duration-500 ease-out`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Phase Lock (Hidden on mobile to save space, but Phase Name is in Profile Button) */}
        <div className={`hidden md:flex items-center gap-3 ${theme.bg} px-4 py-2 rounded-2xl border-2 border-dashed ${theme.border}`}>
          {nextPhase ? (
            <>
              <div className={`${theme.text} text-right opacity-80`}>
                <p className="text-[10px] uppercase font-black tracking-widest opacity-60">Bloqueado</p>
                <p className="text-xs font-bold">{nextPhase.name}</p>
              </div>
              <div className={`${theme.card} p-1.5 rounded-lg border-2 ${theme.border}`}>
                <Lock size={16} className={`${theme.text} opacity-50`} />
              </div>
            </>
          ) : (
             <div className="text-yellow-500 flex items-center gap-2 font-black">
                <Unlock size={18} />
                <span>MAX</span>
             </div>
          )}
        </div>

      </div>
    </div>
  );
}