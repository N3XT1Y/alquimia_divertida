import React, { useState, useEffect } from 'react';
import { ZoneProgress, ThemeColors } from '../types';
import { getXPForNextLevel } from '../services/gameLogic';
import { Star, Lock, Unlock, UserCircle2, Trophy, MapPin, Menu, Heart } from 'lucide-react';

interface Props {
  progress: ZoneProgress | null; 
  userId: string;
  theme: ThemeColors;
  onOpenProfile: () => void;
  onOpenCommunity: () => void;
  onOpenMobileMenu?: () => void; // New prop for mobile menu
  zoneName: string;
  lives: number;
  nextLifeRegenAt: number;
}

const PHASES = [
  { level: 1, name: "Iniciado" },
  { level: 6, name: "Aprendiz" },
  { level: 11, name: "Perito" },
  { level: 16, name: "Mestre" },
  { level: 21, name: "Grão-Mestre" },
  { level: 26, name: "Lendário" },
  { level: 31, name: "Mítico" },
  { level: 36, name: "Divino" },
  { level: 41, name: "Criador" },
  { level: 46, name: "Onisciente" },
];

export default function StatusPanel({ progress, userId, theme, onOpenProfile, onOpenCommunity, onOpenMobileMenu, zoneName, lives, nextLifeRegenAt }: Props) {
  const level = progress ? progress.level : 1;
  const currentPD = progress ? progress.currentPD : 0;
  
  const currentPhase = PHASES.slice().reverse().find(p => level >= p.level) || PHASES[0];
  const nextPhase = PHASES.find(p => p.level > level);

  const pdForNext = getXPForNextLevel(level);
  const progressPct = Math.min(100, (currentPD / pdForNext) * 100);

  // Timer logic for Life Regen
  const [timeLeftStr, setTimeLeftStr] = useState("");

  useEffect(() => {
    if (lives >= 5 || nextLifeRegenAt === 0) {
      setTimeLeftStr("");
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const diff = Math.max(0, nextLifeRegenAt - now);
      if (diff === 0) {
         setTimeLeftStr("");
      } else {
         const m = Math.floor(diff / 60000);
         const s = Math.floor((diff % 60000) / 1000);
         setTimeLeftStr(`${m}:${s.toString().padStart(2, '0')}`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [lives, nextLifeRegenAt]);

  return (
    <div className={`w-full ${theme.card} border-b-4 ${theme.border} p-3 shadow-sm z-30 sticky top-0 transition-colors duration-500`}>
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 md:gap-3">
        
        {/* Left: User Profile & Level */}
        <div className="flex gap-2 shrink-0">
          <button 
            onClick={onOpenProfile}
            className={`flex items-center gap-2 md:gap-3 w-auto ${theme.bg} px-2 md:px-3 py-2 rounded-2xl border-2 ${theme.border} hover:brightness-95 transition-all active:scale-95`}
          >
            <div className="relative flex-shrink-0">
               <div className="w-8 h-8 md:w-10 md:h-10 bg-yellow-400 rounded-xl border-2 border-yellow-600 flex items-center justify-center text-white font-black text-sm md:text-lg shadow-[2px_2px_0_0_rgba(202,138,4,1)] transform -rotate-2">
                  {level}
              </div>
            </div>
            <div className="text-left block"> 
              <h1 className={`${theme.text} font-black text-xs md:text-sm flex items-center gap-1 max-w-[80px] md:max-w-[150px] truncate`}>
                {userId} <UserCircle2 size={14} className="opacity-50 flex-shrink-0 hidden md:block" />
              </h1>
              <span className={`${theme.text} opacity-60 text-[8px] md:text-[10px] font-black uppercase tracking-wider block`}>{currentPhase.name}</span>
            </div>
          </button>
        </div>

        {/* Center: Lives & XP Bar */}
        <div className="flex-1 max-w-md mx-auto px-1 md:px-6 flex flex-col items-center">
            
            {/* XP Info Line */}
            <div className={`w-full flex justify-between text-[8px] md:text-[10px] font-black opacity-60 mb-1 px-1 uppercase tracking-wider ${theme.text}`}>
                <span className="flex items-center gap-1"><Star size={10} className="fill-current"/> {currentPD} PD</span>
                <span className="flex items-center gap-1"><MapPin size={10} /> {zoneName}</span>
            </div>
            
            {/* XP Bar */}
            <div className={`w-full h-4 md:h-6 ${theme.bg} rounded-full overflow-hidden border-2 ${theme.border} relative mb-1`}>
                <div className="absolute inset-0 opacity-10 bg-[length:10px_10px] bg-[repeating-linear-gradient(45deg,#000_0,#000_1px,transparent_0,transparent_50%)]"></div>
                <div 
                    className={`h-full ${theme.accent.split(' ')[0]} border-r-4 ${theme.accent.split(' ')[1]} transition-all duration-500 ease-out`}
                    style={{ width: `${progressPct}%` }}
                />
            </div>

            {/* Lives Indicator (Inserted Below XP Bar) */}
            <div className="flex items-center gap-1 mt-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                    <Heart 
                        key={i} 
                        size={12} 
                        className={`
                            transition-all duration-300
                            ${i <= lives 
                                ? 'fill-red-500 text-red-600 drop-shadow-sm scale-100' 
                                : 'fill-slate-200 text-slate-300 scale-75'}
                        `}
                    />
                ))}
                {lives < 5 && timeLeftStr && (
                    <span className="text-[9px] font-bold text-slate-400 ml-1 tabular-nums tracking-tighter">
                        +{timeLeftStr}
                    </span>
                )}
            </div>

        </div>

        {/* Right: Actions (Desktop Phase Lock, Mobile Menu) */}
        <div className="flex gap-2 shrink-0">
            
            {/* Desktop: Phase Lock */}
            <div className={`hidden md:flex items-center gap-3 ${theme.bg} px-4 py-2 rounded-2xl border-2 border-dashed ${theme.border}`}>
              {nextPhase ? (
                <>
                  <div className={`${theme.text} text-right opacity-80`}>
                    <p className="text-[10px] uppercase font-black tracking-widest opacity-60">Próximo</p>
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

            {/* Mobile: Ranking Icon */}
            <button
               onClick={onOpenCommunity}
               className={`md:hidden ${theme.bg} w-10 h-10 rounded-2xl border-2 ${theme.border} flex items-center justify-center text-yellow-500 hover:text-yellow-600 transition-all active:scale-95`}
               title="Ranking"
            >
               <Trophy size={20} strokeWidth={3} />
            </button>

            {/* Desktop: Community Icon */}
            <button
               onClick={onOpenCommunity}
               className={`hidden md:flex ${theme.bg} w-14 rounded-2xl border-2 ${theme.border} items-center justify-center text-yellow-500 hover:text-yellow-600 transition-all active:scale-95`}
               title="Comunidade"
            >
               <Trophy size={20} strokeWidth={3} className="md:w-6 md:h-6" />
            </button>

            {/* Mobile: Hamburger Menu (Evolution Tree) */}
            {onOpenMobileMenu && (
                <button
                    onClick={onOpenMobileMenu}
                    className={`md:hidden ${theme.bg} w-10 h-10 rounded-2xl border-2 ${theme.border} flex items-center justify-center ${theme.text} hover:opacity-80 transition-all active:scale-95`}
                >
                    <Menu size={24} strokeWidth={3} />
                </button>
            )}
        </div>

      </div>
    </div>
  );
}