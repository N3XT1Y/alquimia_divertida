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
    // Only used for triggering re-renders, calculations are passed via props now (timeLeft in orders)
    const interval = setInterval(() => setTick(t => t + 1), 500);
    return () => clearInterval(interval);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleContainerDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isExpanded && orders.length > 0) {
      setIsExpanded(true);
    }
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
    <div 
      className="flex flex-col w-full md:w-auto md:items-start pointer-events-auto"
      onDragEnter={handleContainerDragEnter}
    >
      
      {/* Mobile: Header is part of the bar wrapper usually, but here we integrate tighter */}
      {/* Desktop Toggle Button */}
      <button 
        onClick={toggleExpand}
        className={`
          hidden md:flex relative items-center gap-2 px-3 py-2 rounded-full shadow-lg border-2 ${theme.border} ${theme.bg} cursor-pointer hover:scale-105 transition-transform z-50 shrink-0 mb-2
          ${orders.length > 0 ? 'animate-bounce-slow' : 'opacity-90'}
        `}
      >
        <Truck size={16} className={theme.text} />
        <span className={`text-xs font-black uppercase tracking-widest ${theme.text}`}>
          Exped. ({orders.length})
        </span>
        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        
        {orders.length > 0 && !isExpanded && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
        )}
      </button>

      {/* Content Container */}
      <div className={`
        w-full transition-all duration-300 ease-in-out
        md:overflow-hidden md:w-auto
        ${isExpanded 
           ? 'md:max-h-96 md:opacity-100' 
           : 'md:max-h-0 md:opacity-0'}
        /* On Mobile: Always visible, horizontal scroll, full width */
        block
      `}>
        <div className={`
            flex flex-row md:flex-col gap-2 p-1 overflow-x-auto md:overflow-x-hidden pb-2 md:pb-0 
            w-full scrollbar-hide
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
              // Logic: timeLeft represents remaining MS. 
              const percentageLeft = Math.max(0, (order.timeLeft / order.initialDuration) * 100);
              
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
                    shrink-0 w-[48%] md:w-60 bg-white rounded-xl border-4 ${theme.border} shadow-sm md:shadow-2xl relative overflow-hidden group hover:scale-[1.02] transition-transform origin-center
                    flex flex-row md:flex-col items-center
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

                  {/* Content */}
                  <div className="relative z-10 p-2 flex flex-row md:flex-col items-center text-center w-full justify-center gap-2">
                    
                    {/* Item Icon */}
                    <div className="w-8 h-8 md:w-12 md:h-12 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-xl md:text-3xl bg-white/50">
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

                  {/* Drop Overlay */}
                  <div className="absolute inset-0 bg-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border-4 border-blue-400 rounded-lg flex items-center justify-center z-20">
                     <span className="bg-white/90 text-[10px] font-bold px-2 py-1 rounded shadow-sm opacity-0 group-hover:opacity-100 transition-opacity text-blue-600">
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
  );
}