import React from 'react';
import { ZoneId } from '../types';
import { Beaker, Cat, Utensils, GraduationCap, ArrowRight, Lock } from 'lucide-react';

interface Props {
  onSelectZone: (zone: ZoneId) => void;
  currentLevel: number; 
}

export default function ZoneSelector({ onSelectZone, currentLevel }: Props) {
  // Alterado para guardar a referência do componente do ícone, permitindo redimensionamento via classes CSS
  const zones = [
    { 
      id: 'lab' as ZoneId, 
      name: 'Laboratório', 
      Icon: Beaker, 
      color: 'bg-blue-500 border-blue-700', 
      desc: 'Manipule os elementos fundamentais.',
      minLevel: 1
    },
    { 
      id: 'zoo' as ZoneId, 
      name: 'Zoológico', 
      Icon: Cat, 
      color: 'bg-green-500 border-green-700', 
      desc: 'Descubra a fauna, dos oceanos à savana.',
      minLevel: 1
    },
    { 
      id: 'restaurant' as ZoneId, 
      name: 'Restaurante', 
      Icon: Utensils, 
      color: 'bg-orange-500 border-orange-700', 
      desc: 'Cozinhe pratos deliciosos.',
      minLevel: 1
    },
    { 
      id: 'school' as ZoneId, 
      name: 'Escola', 
      Icon: GraduationCap, 
      color: 'bg-purple-500 border-purple-700', 
      desc: 'Conhecimento e tecnologia.',
      minLevel: 1
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-6 flex flex-col items-center justify-center min-h-0">
      <div className="max-w-4xl w-full flex flex-col h-full md:h-auto justify-center">
        <div className="shrink-0 mb-4 md:mb-8">
            <h1 className="text-3xl md:text-5xl font-black text-slate-800 text-center mb-1 uppercase tracking-tight">
            Multiverso
            </h1>
            <p className="text-slate-500 text-center font-bold text-xs md:text-lg">
            Escolha uma dimensão para explorar.
            </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-2 gap-3 md:gap-6 pb-safe-area">
          {zones.map((zone) => {
            const isLocked = false; 

            return (
              <button
                key={zone.id}
                onClick={() => !isLocked && onSelectZone(zone.id)}
                disabled={isLocked}
                className={`
                  relative group overflow-hidden rounded-2xl md:rounded-3xl border-b-4 md:border-b-8 border-2 transition-all duration-300 text-left p-3 md:p-6
                  flex flex-col md:flex-row items-center md:items-start text-center md:text-left gap-2 md:gap-4
                  ${isLocked ? 'bg-slate-200 border-slate-300 cursor-not-allowed opacity-70' : `${zone.color} border-opacity-50 hover:scale-[1.02] active:scale-95 shadow-md md:shadow-xl`}
                `}
              >
                {/* Background Decor */}
                <div className="absolute -right-6 -bottom-6 md:-right-10 md:-bottom-10 opacity-20 text-white transform rotate-12 scale-150 pointer-events-none">
                  <zone.Icon size={64} />
                </div>

                <div className="relative z-10 shrink-0">
                  <div className="p-2 md:p-3 bg-white/20 rounded-xl md:rounded-2xl backdrop-blur-sm shadow-inner inline-flex">
                    <zone.Icon className="w-6 h-6 md:w-12 md:h-12 text-white" />
                  </div>
                </div>

                <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between h-full">
                     <div>
                        <h2 className="text-sm md:text-2xl font-black uppercase tracking-wide text-white leading-tight">
                        {zone.name}
                        </h2>
                        <p className="font-medium text-white/90 text-[10px] md:text-sm mt-1 leading-tight line-clamp-2">
                        {zone.desc}
                        </p>
                     </div>
                     
                     <div className="mt-2 md:mt-4 flex items-center justify-center md:justify-start gap-1 md:gap-2 font-bold text-[9px] md:text-xs uppercase tracking-widest bg-black/20 w-fit px-2 py-1 md:px-3 rounded-full mx-auto md:mx-0 text-white">
                        {isLocked ? (
                             <><Lock size={12} className="md:w-3.5 md:h-3.5" /> Bloqueado</>
                        ) : (
                          <>Entrar <ArrowRight size={12} className="md:w-3.5 md:h-3.5" /></>
                        )}
                     </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}