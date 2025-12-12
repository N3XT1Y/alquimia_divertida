import React from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, MousePointer2 } from 'lucide-react';

interface Props {
  text: string;
}

export default function TutorialTooltip({ text }: Props) {
  return (
    <div className="absolute z-50 pointer-events-none animate-bounce">
        <div className="bg-slate-800 text-white px-4 py-2 rounded-xl shadow-xl border-2 border-white font-bold text-sm md:text-base flex items-center gap-2 max-w-[200px] text-center">
           <MousePointer2 size={18} className="text-yellow-400" />
           {text}
        </div>
        <div className="w-4 h-4 bg-slate-800 transform rotate-45 mx-auto -mt-2 border-r-2 border-b-2 border-white"></div>
    </div>
  );
}