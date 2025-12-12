import React, { useEffect, useState } from 'react';
import { ShippingOrder, ThemeColors, DragData } from '../types';
import { ELEMENTS } from '../constants';
import { Truck, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  orders: ShippingOrder[];
  onShipItem: (orderId: string, itemId: string) => void;
  theme: ThemeColors;
}

export default function ShippingTerminal({ orders, onShipItem, theme }: Props) {
  const [, setTick] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 500);
    return () => clearInterval(interval);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent, order: ShippingOrder) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const json = e.dataTransfer.getData('application/json');
      if (!json) return;
      const data: DragData = JSON.parse(json);
      
      if (data.id === order.itemId) {
        onShipItem(order.id, data.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleExpand = () => setIsExpanded(!isExpanded);

  return (
    <div className="flex items-start">
      {/* Interaction Wrapper: Flex Row on Mobile (Right), Flex Col on Desktop (Down) */}
      <div className="pointer-events-auto transition-all duration-300 ease-in-out flex flex-row md:flex-col items-start">
        
        {/* Header Button */}
        <button 
          onClick={toggleExpand}
          className={`
            relative flex items-center gap-2 px-3 py-2 rounded-full shadow-lg border-2 ${theme.border} ${theme.bg} cursor-pointer hover:scale-105 transition-transform z-50 shrink-0
            ${orders.length > 0 ? 'animate-bounce-slow' : 'opacity-90'}
          `}
        >
          <Truck size={16} className={theme.text} />
          <span className={`text-[10px] md:text-xs font-black uppercase tracking-widest ${theme.text}`}>
            Exped. ({orders.length})
          </span>
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          
          {orders.length > 0 && !isExpanded && (
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
          )}
        </button>

        {/* Content - Expands Width on Mobile, Height on Desktop */}
        <div className={`
          overflow-hidden transition-all duration-300 ease-in-out
          ${isExpanded 
             ? 'max-w-[70vw] opacity-100 ml-2 md:max-w-none md:max-h-96 md:ml-0 md:mt-2' 
             : 'max-w-0 opacity-0 ml-0 md:max-w-none md:max-h-0 md:ml-0 md:mt-0'}
        `}>
          <div className="flex flex-row md:flex-col gap-2 p-1 overflow-x-auto md:overflow-x-hidden pb-2 md:pb-0">
            {orders.length === 0 ? (
               <div className={`shrink-0 px-4 py-2 rounded-xl ${theme.card} border-2 border-dashed ${theme.border} text-[10px] font-bold uppercase opacity-60 shadow-xl backdrop-blur-sm whitespace-nowrap`}>
                 Sem pedidos...
               </div>
            ) : (
              orders.map(order => {
                const item = ELEMENTS[order.itemId];
                if (!item) return null;

                const now = Date.now();
                const timeLeft = order.expiresAt - now;
                const percentageLeft = Math.max(0, (timeLeft / order.initialDuration) * 100);
                
                let barColor = 'bg-blue-500';
                if (percentageLeft < 30) barColor = 'bg-red-500';
                else if (percentageLeft < 60) barColor = 'bg-yellow-500';
                else barColor = 'bg-green-500';

                return (
                  <div 
                    key={order.id}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, order)}
                    className={`
                      shrink-0 w-36 bg-white rounded-xl border-4 ${theme.border} shadow-2xl relative overflow-hidden group hover:scale-105 transition-transform origin-top-left
                    `}
                  >
                    <div className="h-1.5 w-full bg-slate-200">
                      <div className={`h-full ${barColor} transition-all duration-500 linear`} style={{ width: `${percentageLeft}%` }} />
                    </div>

                    <div className="p-2 flex flex-col items-center text-center">
                      <div className="text-[8px] uppercase font-bold text-slate-400 mb-1 truncate w-full">{order.npcName}</div>
                      
                      <div className="w-8 h-8 mb-1 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-xl bg-slate-50">
                        {item.emoji}
                      </div>

                      <div className={`font-black text-[10px] leading-tight ${theme.text} mb-1 truncate w-full`}>{item.name}</div>
                      
                      <div className="text-[9px] font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full border border-green-200">
                        +{order.rewardPD} PD
                      </div>
                    </div>

                    <div className="absolute inset-0 bg-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border-4 border-blue-400 rounded-lg flex items-center justify-center">
                       <span className="bg-white/90 text-[10px] font-bold px-2 py-1 rounded shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                         Solte Aqui
                       </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}