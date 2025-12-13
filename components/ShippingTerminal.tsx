import React, { useEffect, useState } from 'react';
import { ShippingOrder, ThemeColors, DragData } from '../types';
import { ELEMENTS } from '../constants';
import { Truck, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  orders: ShippingOrder[];
  onShipItem: (orderId: string, itemId: string) => void;
  theme: ThemeColors;
  // New props for Mobile Interaction
  onMobileAction?: (type: 'SHIP', item: { orderId: string }, rect: DOMRect) => void;
  mobileSelection?: { id: string, sourceType: string } | null;
}

export default function ShippingTerminal({ orders, onShipItem, theme, onMobileAction, mobileSelection }: Props) {
  const [, setTick] = useState(0);
  
  useEffect(() => {
    // Only used for triggering re-renders (timers)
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

  const handleClick = (e: React.MouseEvent, order: ShippingOrder) => {
     if (!onMobileAction || !mobileSelection) return;

     // Only trigger if the selected item matches the order
     if (mobileSelection.id === order.itemId) {
         const rect = e.currentTarget.getBoundingClientRect();
         onMobileAction('SHIP', { orderId: order.id }, rect);
     }
  };

  return (
    <div className="flex flex-col w-full pointer-events-auto h-full">
      
      {/* Title Block - Desktop Only (Replaces Toggle Button) */}
      <div className={`
          hidden md:flex items-center gap-2 px-3 py-2 rounded-xl border-2 ${theme.border} ${theme.bg} mb-2 w-full justify-center shadow-sm
        `}>
        <Truck size={16} className={theme.text} />
        <span className={`text-xs font-black uppercase tracking-widest ${theme.text}`}>
          Exped. ({orders.length})
        </span>
      </div>

      {/* Content Container */}
      <div className={`
        w-full block md:h-full
      `}>
        <div className={`
            flex flex-row md:flex-col gap-2 p-1 overflow-x-auto md:overflow-y-auto pb-2 md:pb-10
            w-full scrollbar-hide md:items-stretch h-full
        `}>
          {orders.length === 0 ? (
             <div className={`w-full md:w-auto text-center shrink-0 px-4 py-2 rounded-xl ${theme.card} border-2 border-dashed ${theme.border} text-[10px] font-bold uppercase opacity-60 shadow-xl backdrop-blur-sm whitespace-nowrap`}>
               Sem pedidos...
             </div>
          ) : (
            orders.map(order => {
              const item = ELEMENTS[order.itemId];
              if (!item) return null;

              // Use timeLeft directly from logic for percentage calculation
              const percentageLeft = Math.max(0, (order.timeLeft / order.initialDuration) * 100);
              
              let barColor = 'bg-blue-500';
              if (percentageLeft < 30) barColor = 'bg-red-500';
              else if (percentageLeft < 60) barColor = 'bg-yellow-500';
              else barColor = 'bg-green-500';
              
              // Mobile Interaction: Is this order a valid target for the currently selected item?
              const isValidTarget = mobileSelection?.id === order.itemId;

              return (
                <div 
                  key={order.id}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, order)}
                  onClick={(e) => handleClick(e, order)}
                  className={`
                    shrink-0 w-[45%] md:w-full bg-white rounded-lg md:rounded-xl border-2 md:border-4 ${theme.border} shadow-sm md:shadow-md relative overflow-hidden group hover:scale-[1.02] transition-transform origin-center
                    flex flex-row md:flex-col items-center
                    ${isValidTarget ? 'ring-4 ring-green-400 ring-offset-2 animate-pulse cursor-pointer border-green-500' : ''}
                  `}
                >
                  {/* Progress Bar Background */}
                  <div className="absolute top-0 left-0 right-0 h-full w-full bg-slate-100 z-0">
                      <div className={`h-full ${barColor} opacity-10 transition-all duration-500 linear`} style={{ width: `${percentageLeft}%` }} />
                  </div>
                  
                  {/* Progress Line Desktop */}
                  <div className="hidden md:block absolute top-0 left-0 w-full h-1.5 bg-slate-200 z-10">
                    <div className={`h-full ${barColor}`} style={{ width: `${percentageLeft}%` }} />
                  </div>
                   {/* Progress Line Mobile */}
                   <div className="md:hidden absolute bottom-0 left-0 w-full h-1 bg-slate-200 z-10">
                    <div className={`h-full ${barColor}`} style={{ width: `${percentageLeft}%` }} />
                  </div>

                  {/* Content */}
                  <div className="relative z-10 p-1 md:p-3 flex flex-row md:flex-col items-center text-center w-full justify-center gap-2">
                    
                    {/* Item Icon */}
                    <div className="w-8 h-8 md:w-14 md:h-14 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-xl md:text-3xl bg-white/50">
                      {item.emoji}
                    </div>

                    {/* Item Name */}
                    <div className={`font-black text-[10px] md:text-xs leading-tight ${theme.text} truncate md:w-full text-right md:text-center flex-1`}>
                        {item.name}
                    </div>
                    
                    {/* Reward Badge */}
                    <div className="text-[9px] md:text-[10px] font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full border border-green-200 shrink-0">
                      +{order.rewardPD} PD
                    </div>
                  </div>

                  {/* Drop Overlay (Desktop) */}
                  <div className="absolute inset-0 bg-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border-4 border-blue-400 rounded-lg flex items-center justify-center z-20">
                     <span className="bg-white/90 text-[10px] font-bold px-2 py-1 rounded shadow-sm opacity-0 group-hover:opacity-100 transition-opacity text-blue-600">
                       Solte Aqui
                     </span>
                  </div>

                  {/* Valid Target Overlay (Mobile) */}
                   {isValidTarget && (
                      <div className="md:hidden absolute inset-0 bg-green-500/20 z-20 pointer-events-none flex items-center justify-center">
                          <span className="bg-green-500 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-full shadow-sm animate-bounce">
                             Enviar!
                          </span>
                      </div>
                   )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}