import React, { useState } from 'react';
import { THEMES } from '../constants';
import { ThemeId } from '../types';
import { X, Check, LogOut, KeyRound, Loader2, User, Edit3, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface Props {
  currentName: string;
  currentTheme: ThemeId;
  onClose: () => void;
  onSave: (name: string, theme: ThemeId) => void;
  onLogout: () => void;
}

export default function ProfileModal({ currentName, currentTheme, onClose, onSave, onLogout }: Props) {
  const [name, setName] = useState(currentName);
  const [theme, setTheme] = useState<ThemeId>(currentTheme);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  const themeNames: Record<ThemeId, string> = {
    default: "Céu Azul",
    dark: "Noite Épica",
    nature: "Floresta",
    retro: "Quadrinhos",
    candy: "Doce Sonho"
  };

  const handleChangePassword = async () => {
      if(newPassword.length < 6) {
          setPwdMsg("A senha deve ter 6+ caracteres");
          return;
      }
      setPwdLoading(true);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      setPwdLoading(false);
      if(error) setPwdMsg("Erro ao alterar senha.");
      else {
          setPwdMsg("Senha alterada com sucesso!");
          setNewPassword('');
          setTimeout(() => setShowPasswordChange(false), 2000);
      }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`w-full max-w-md bg-white rounded-[2rem] p-6 border-b-8 border-slate-200 shadow-2xl transform transition-all animate-in zoom-in-95 duration-200 ${THEMES[currentTheme].text} max-h-[90vh] overflow-y-auto`}>
        
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-black uppercase tracking-wider flex items-center gap-2">
            <div className="bg-blue-100 p-2 rounded-xl text-blue-500">
                <User className="w-6 h-6" strokeWidth={3} />
            </div>
            Configurações
          </h2>
          <button onClick={onClose} className="bg-slate-100 p-2 rounded-full hover:bg-slate-200 transition-colors text-slate-500">
            <X size={24} strokeWidth={3} />
          </button>
        </div>

        <div className="space-y-6">
          
          {/* Name Edit Section */}
          <div>
            <label className="block text-xs font-black opacity-50 uppercase tracking-widest mb-2 ml-1">Seu Apelido</label>
            <div className="relative">
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 font-bold text-lg focus:outline-none focus:border-blue-400 focus:bg-white transition-all text-slate-700"
                />
                <Edit3 className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5 pointer-events-none" />
            </div>
          </div>

          <div>
             <label className="block text-xs font-black opacity-50 uppercase tracking-widest mb-3 ml-1">Tema Visual</label>
             <div className="grid grid-cols-3 gap-3">
               {(Object.keys(THEMES) as ThemeId[]).map((t) => (
                 <button
                   key={t}
                   onClick={() => setTheme(t)}
                   className={`
                     relative p-3 rounded-xl border-b-4 font-bold text-[10px] md:text-xs uppercase tracking-wide transition-all active:border-b-0 active:translate-y-1
                     ${theme === t ? 'scale-105 shadow-lg z-10' : 'opacity-60 hover:opacity-100'}
                     ${t === 'dark' ? 'bg-slate-800 text-white border-slate-950' : 
                       t === 'retro' ? 'bg-yellow-300 text-black border-yellow-600' :
                       t === 'nature' ? 'bg-green-400 text-white border-green-700' :
                       t === 'candy' ? 'bg-pink-300 text-white border-pink-600' :
                       'bg-blue-400 text-white border-blue-700'
                     }
                   `}
                 >
                   {themeNames[t]}
                   {theme === t && (
                     <div className="absolute -top-2 -right-2 bg-white text-slate-800 rounded-full p-0.5 border-2 border-slate-200 shadow-sm">
                       <Check size={12} strokeWidth={4} />
                     </div>
                   )}
                 </button>
               ))}
             </div>
          </div>
        </div>

        {/* Change Password Section */}
        <div className="mt-6 pt-6 border-t-2 border-dashed border-slate-200">
            {!showPasswordChange ? (
                <button 
                    onClick={() => setShowPasswordChange(true)}
                    className="w-full py-3 border-2 border-slate-200 rounded-xl flex items-center justify-center gap-2 text-sm font-bold text-slate-500 hover:text-blue-500 hover:border-blue-200 transition-colors bg-slate-50"
                >
                    <KeyRound size={16} /> Alterar Senha
                </button>
            ) : (
                <div className="bg-slate-50 p-4 rounded-xl border-2 border-slate-100 animate-in fade-in slide-in-from-top-2">
                     <label className="block text-xs font-bold opacity-70 mb-2 uppercase tracking-wide">Nova Senha</label>
                     <div className="flex gap-2">
                        <div className="flex-1 relative">
                          <input 
                              type={showNewPassword ? "text" : "password"}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              className="w-full bg-white border-2 border-slate-200 rounded-lg pl-3 pr-10 py-2 text-sm font-bold outline-none focus:border-blue-400"
                              placeholder="Mín. 6 caracteres"
                          />
                          <button 
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-500"
                          >
                             {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                        <button 
                            onClick={handleChangePassword}
                            disabled={pwdLoading}
                            className="bg-blue-500 text-white px-4 rounded-lg font-bold text-sm hover:bg-blue-600 disabled:opacity-50 border-b-2 border-blue-700 active:border-b-0 active:translate-y-px"
                        >
                            {pwdLoading ? <Loader2 className="animate-spin w-4 h-4" /> : 'OK'}
                        </button>
                     </div>
                     {pwdMsg && <p className="text-xs font-bold text-blue-600 mt-2">{pwdMsg}</p>}
                     <button onClick={() => setShowPasswordChange(false)} className="text-xs font-bold text-slate-400 mt-2 hover:underline w-full text-center">Cancelar</button>
                </div>
            )}
        </div>

        <div className="mt-6 space-y-3">
          <button 
            onClick={() => onSave(name, theme)}
            className="w-full py-4 rounded-xl font-black text-white bg-green-500 hover:bg-green-600 border-b-4 border-green-700 active:border-b-0 active:translate-y-1 transition-all text-lg shadow-lg flex justify-center gap-2 items-center"
          >
            <Check strokeWidth={4} size={20} /> Salvar & Voltar
          </button>
          
          <button 
            onClick={onLogout}
            className="w-full py-3 rounded-xl font-bold text-red-500 bg-red-50 hover:bg-red-100 border-2 border-red-100 transition-colors flex items-center justify-center gap-2"
          >
            <LogOut size={18} strokeWidth={2.5} /> Sair do Jogo
          </button>
        </div>

      </div>
    </div>
  );
}