import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { ThemeId, LeaderboardEntry } from '../types';
import { THEMES } from '../constants';
import { X, Trophy, Loader2, Crown, Medal, CalendarClock, Globe } from 'lucide-react';

interface Props {
  theme: ThemeId;
  onClose: () => void;
  currentUserId: string;
  shouldNotifyReset: boolean;
  onResetNotified: () => void;
  onShowFeedback: (text: string, type: 'success' | 'error' | 'info') => void;
}

type TabMode = 'WEEKLY' | 'GENERAL';

export default function CommunityModal({ theme, onClose, currentUserId, shouldNotifyReset, onResetNotified, onShowFeedback }: Props) {
  const [loading, setLoading] = useState(true);
  const [ranking, setRanking] = useState<LeaderboardEntry[]>([]);
  const [tabMode, setTabMode] = useState<TabMode>('WEEKLY');
  const currentTheme = THEMES[theme];

  useEffect(() => {
    fetchRanking(tabMode);
    
    // Check if a weekly reset happened recently and notify the user now that they opened the ranking
    if (shouldNotifyReset) {
      onShowFeedback("Nova Semana! Ranking Resetado.", 'info');
      onResetNotified();
    }
  }, [tabMode]);

  const fetchRanking = async (mode: TabMode) => {
    setLoading(true);
    try {
      const orderByColumn = mode === 'WEEKLY' ? 'weekly_pd' : 'total_pd';

      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, total_pd, weekly_pd, level')
        .order(orderByColumn, { ascending: false })
        .limit(50);

      if (error) throw error;
      setRanking(data || []);
    } catch (err) {
      console.error("Erro ao carregar ranking", err);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (index: number) => {
    if (index === 0) return <Crown size={20} className="text-yellow-500 fill-yellow-500 animate-bounce-slow" />;
    if (index === 1) return <Medal size={20} className="text-slate-400 fill-slate-300" />;
    if (index === 2) return <Medal size={20} className="text-orange-400 fill-orange-300" />;
    return <span className="font-black opacity-50 text-sm">#{index + 1}</span>;
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200 font-fredoka">
      <div className={`w-full max-w-md bg-white rounded-[2rem] p-0 border-b-8 border-slate-200 shadow-2xl transform transition-all animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col overflow-hidden`}>
        
        {/* Header */}
        <div className={`p-6 pb-2 bg-gradient-to-b from-yellow-50 to-white border-b ${currentTheme.border}`}>
            <div className="flex justify-between items-center mb-4">
                <h2 className={`text-2xl font-black uppercase tracking-wider flex items-center gap-2 ${currentTheme.text}`}>
                    <div className="bg-yellow-100 p-2 rounded-xl text-yellow-600">
                        <Trophy className="w-6 h-6" strokeWidth={3} />
                    </div>
                    Ranking
                </h2>
                <button onClick={onClose} className="bg-slate-100 p-2 rounded-full hover:bg-slate-200 transition-colors text-slate-500">
                    <X size={24} strokeWidth={3} />
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 p-1 bg-slate-100 rounded-xl mb-1">
                <button 
                  onClick={() => setTabMode('WEEKLY')}
                  className={`flex-1 py-2 rounded-lg font-bold text-xs uppercase flex items-center justify-center gap-1 transition-all ${tabMode === 'WEEKLY' ? 'bg-white shadow-sm text-green-600' : 'text-slate-400 hover:bg-white/50'}`}
                >
                    <CalendarClock size={14} /> Semanal
                </button>
                <button 
                  onClick={() => setTabMode('GENERAL')}
                  className={`flex-1 py-2 rounded-lg font-bold text-xs uppercase flex items-center justify-center gap-1 transition-all ${tabMode === 'GENERAL' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400 hover:bg-white/50'}`}
                >
                    <Globe size={14} /> Geral
                </button>
            </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
           {loading ? (
             <div className="flex justify-center items-center h-40 text-slate-400">
               <Loader2 className="animate-spin w-8 h-8" />
             </div>
           ) : (
             <div className="space-y-2">
                {ranking.map((player, index) => {
                    const isMe = player.id === currentUserId;
                    const isTop3 = index < 3;
                    const displayPD = tabMode === 'WEEKLY' ? (player.weekly_pd || 0) : (player.total_pd || 0);
                    
                    return (
                        <div 
                            key={player.id}
                            className={`
                                flex items-center p-3 rounded-2xl border-2 transition-all
                                ${isMe ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-100 z-10' : 'bg-white border-slate-100'}
                                ${isTop3 ? 'border-b-4' : 'border-b-2'}
                            `}
                        >
                            {/* Rank */}
                            <div className="w-10 h-10 flex items-center justify-center shrink-0 mr-3">
                                {getRankIcon(index)}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <div className={`font-black text-sm truncate flex items-center gap-2 ${isMe ? 'text-blue-600' : 'text-slate-700'}`}>
                                    {player.username || 'Anônimo'}
                                    {isMe && <span className="text-[9px] bg-blue-200 text-blue-700 px-1.5 rounded-full uppercase">Eu</span>}
                                </div>
                                <div className="text-[10px] font-bold text-slate-400 uppercase">
                                    Nível {player.level} {tabMode === 'GENERAL' ? '(Global)' : ''}
                                </div>
                            </div>

                            {/* Points */}
                            <div className="text-right">
                                <div className={`font-black text-sm ${tabMode === 'WEEKLY' ? 'text-green-600' : 'text-blue-600'}`}>
                                    {displayPD} <span className="text-[9px] uppercase">PD</span>
                                </div>
                                <div className="text-[8px] font-bold text-slate-300 uppercase">
                                    {tabMode === 'WEEKLY' ? 'Semana' : 'Total'}
                                </div>
                            </div>
                        </div>
                    );
                })}
                
                {ranking.length === 0 && (
                    <div className="text-center p-8 text-slate-400 font-bold">
                        Ainda não há jogadores no ranking.
                    </div>
                )}
             </div>
           )}
        </div>
        
      </div>
    </div>
  );
}