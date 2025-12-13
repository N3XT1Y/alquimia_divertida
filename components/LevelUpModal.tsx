import React from 'react';
import { PartyPopper, X, Trophy, Sparkles } from 'lucide-react';
import { ThemeColors } from '../types';

interface Props {
  level: number;
  zone: string;
  theme: ThemeColors;
  onClose: () => void;
}

export default function LevelUpModal({ level, zone, theme, onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-300">
      <div className="relative bg-white rounded-[3rem] p-8 max-w-sm w-full text-center border-8 border-yellow-400 shadow-[0_0_50px_rgba(250,204,21,0.5)] transform animate-bounce-slow">
        
        {/* Decorative Particles */}
        <div className="absolute -top-10 -left-10 text-6xl animate-pulse">✨</div>
        <div className="absolute -bottom-10 -right-10 text-6xl animate-pulse delay-700">🎉</div>
        
        {/* Content */}
        <div className="flex flex-col items-center">
            <div className="bg-yellow-400 p-6 rounded-full text-white shadow-xl mb-6 transform -rotate-6 border-4 border-white">
                <Trophy size={64} strokeWidth={2} />
            </div>

            <h2 className="text-4xl font-black text-slate-800 mb-2 uppercase tracking-tighter">Parabéns!</h2>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-sm mb-6">
                Você alcançou um marco!
            </p>

            <div className="bg-slate-100 rounded-2xl p-6 w-full mb-8 border-4 border-slate-200 border-dashed relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-10">
                    <Sparkles size={100} />
                </div>
                <div className="text-sm font-bold text-slate-500 uppercase">Nível da Zona {zone.toUpperCase()}</div>
                <div className="text-6xl font-black text-blue-500 drop-shadow-sm">{level}</div>
            </div>

            <button 
                onClick={onClose}
                className="w-full bg-gradient-to-b from-green-400 to-green-500 text-white font-black text-xl py-4 rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all border-b-4 border-green-700 flex items-center justify-center gap-2"
            >
                <X size={24} strokeWidth={4} /> Continuar Jogando
            </button>
        </div>
      </div>
    </div>
  );
}