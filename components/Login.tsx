import React, { useState } from 'react';
import { Sparkles, Loader2, Mail, Lock, User, ArrowRight, HelpCircle, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface LoginProps {
  onLoginSuccess: () => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'RECOVERY'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(''); 
  const [usernameTouched, setUsernameTouched] = useState(false); // Track if user manually edited username
  const [showPassword, setShowPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Auto-fill nickname logic
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setEmail(val);
    
    // If in register mode and user hasn't manually edited the username,
    // auto-fill it with the part before '@'
    if (mode === 'REGISTER' && !usernameTouched) {
      const parts = val.split('@');
      if (parts[0]) {
        setUsername(parts[0]);
      } else {
        setUsername('');
      }
    }
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(e.target.value);
    setUsernameTouched(true);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'REGISTER') {
        // 1. Sign Up
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });

        if (signUpError) throw signUpError;

        if (data.user) {
            // 2. Create Profile
            const { error: profileError } = await supabase.from('profiles').insert([
                { 
                    id: data.user.id, 
                    username: username || 'Alquimista',
                    level: 1 
                }
            ]);
            
            if (profileError) {
                console.error("Erro ao criar perfil", profileError);
            }

            setMessage("Conta criada! Verifique seu e-mail para confirmar.");
            setMode('LOGIN');
        }
      } else if (mode === 'LOGIN') {
        // Login
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;
        onLoginSuccess();
      } else if (mode === 'RECOVERY') {
        // Reset Password
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setMessage("Verifique seu e-mail para o link de recuperação.");
        setMode('LOGIN');
      }
    } catch (err: any) {
      setError(err.message || "Ocorreu um erro. Verifique seus dados.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 overflow-hidden relative font-fredoka flex flex-col items-center justify-center p-4">
      
      {/* Background Decor (Pattern & Floating Emojis) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
         {/* Grid Pattern Overlay */}
         <div className="absolute inset-0 opacity-10" 
              style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
         </div>

         {/* Floating Emojis */}
         <div className="absolute top-[10%] left-[10%] text-6xl animate-float opacity-30">⏳</div>
         <div className="absolute top-[20%] right-[15%] text-5xl animate-float delay-100 opacity-30">🌌</div>
         <div className="absolute bottom-[15%] left-[20%] text-7xl animate-float delay-200 opacity-30">🔥</div>
         <div className="absolute bottom-[25%] right-[10%] text-6xl animate-float delay-300 opacity-30">💧</div>
         <div className="absolute top-[40%] left-[5%] text-4xl animate-float delay-400 opacity-30">🧬</div>
         <div className="absolute top-[10%] left-[50%] text-5xl animate-float delay-500 opacity-30">🍃</div>

         {/* Glow Orbs */}
         <div className="absolute top-0 right-0 w-96 h-96 bg-yellow-300 rounded-full blur-[100px] opacity-20 animate-pulse"></div>
         <div className="absolute bottom-0 left-0 w-96 h-96 bg-cyan-300 rounded-full blur-[100px] opacity-20 animate-pulse delay-700"></div>
      </div>

      <div className="z-10 w-full max-w-md flex flex-col items-center">
        
        {/* BIG Game Title */}
        <div className="mb-8 relative animate-bounce-slow text-center transform hover:scale-105 transition-transform duration-300">
           <div className="absolute -inset-8 bg-white/20 blur-2xl rounded-full"></div>
           <h1 className="text-6xl md:text-8xl font-black text-white drop-shadow-[0_8px_0_rgba(0,0,0,0.2)] tracking-tighter stroke-text leading-none">
             Alquimia
           </h1>
           <div className="bg-yellow-400 text-orange-900 text-3xl md:text-4xl font-black px-8 py-2 rounded-full border-4 border-white shadow-[0_10px_20px_rgba(0,0,0,0.2)] transform -rotate-3 -mt-4 inline-block relative z-10">
             Divertida
           </div>
        </div>

        {/* Main Card */}
        <div className="w-full bg-white/95 backdrop-blur-sm rounded-[2.5rem] p-6 md:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.3)] border-4 border-white relative">
          
          {/* Header text */}
          <div className="text-center mb-6">
             <h2 className="text-2xl font-black text-slate-700">
                {mode === 'LOGIN' ? 'Bem-vindo!' : mode === 'REGISTER' ? 'Novo Alquimista' : 'Recuperar'}
             </h2>
             <p className="text-slate-400 font-bold text-sm">
                {mode === 'LOGIN' ? 'Entre para jogar' : mode === 'REGISTER' ? 'Crie seu laboratório' : 'Resgate sua conta'}
             </p>
          </div>

          {/* Feedback Messages */}
          {error && (
             <div className="mb-4 bg-red-100 text-red-600 px-4 py-3 rounded-2xl border-2 border-red-200 font-bold text-xs flex items-center gap-2 animate-shake">
                <div className="bg-red-500 text-white rounded-full p-1"><HelpCircle size={12}/></div>
                {error}
             </div>
          )}
          {message && (
             <div className="mb-4 bg-green-100 text-green-700 px-4 py-3 rounded-2xl border-2 border-green-200 font-bold text-xs flex items-center gap-2">
                <div className="bg-green-500 text-white rounded-full p-1"><Sparkles size={12}/></div>
                {message}
             </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            
            {mode === 'REGISTER' && (
               <div className="relative group">
                 <div className="absolute left-4 top-1/2 -translate-y-1/2 bg-indigo-100 p-2 rounded-xl text-indigo-500 group-focus-within:bg-indigo-500 group-focus-within:text-white transition-colors">
                    <User size={20} strokeWidth={3} />
                 </div>
                 <input 
                   type="text" 
                   required
                   value={username}
                   onChange={handleUsernameChange}
                   className="w-full bg-slate-50 border-2 border-slate-200 text-slate-700 font-bold rounded-2xl py-4 pl-16 pr-4 outline-none focus:border-indigo-400 focus:bg-white transition-all placeholder:text-slate-300"
                   placeholder="Seu Apelido"
                 />
               </div>
            )}

            <div className="relative group">
               <div className="absolute left-4 top-1/2 -translate-y-1/2 bg-indigo-100 p-2 rounded-xl text-indigo-500 group-focus-within:bg-indigo-500 group-focus-within:text-white transition-colors">
                  <Mail size={20} strokeWidth={3} />
               </div>
               <input 
                 type="email" 
                 required
                 value={email}
                 onChange={handleEmailChange}
                 className="w-full bg-slate-50 border-2 border-slate-200 text-slate-700 font-bold rounded-2xl py-4 pl-16 pr-4 outline-none focus:border-indigo-400 focus:bg-white transition-all placeholder:text-slate-300"
                 placeholder="Seu E-mail"
               />
            </div>

            {mode !== 'RECOVERY' && (
                <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 bg-indigo-100 p-2 rounded-xl text-indigo-500 group-focus-within:bg-indigo-500 group-focus-within:text-white transition-colors">
                        <Lock size={20} strokeWidth={3} />
                    </div>
                    <input 
                        type={showPassword ? "text" : "password"} 
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-slate-50 border-2 border-slate-200 text-slate-700 font-bold rounded-2xl py-4 pl-16 pr-12 outline-none focus:border-indigo-400 focus:bg-white transition-all placeholder:text-slate-300"
                        placeholder="Sua Senha"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500 transition-colors p-1"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                </div>
            )}

            {/* BIG PLAY BUTTON */}
            <button 
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-gradient-to-b from-green-400 to-green-500 border-b-4 border-green-700 text-white font-black text-xl py-4 rounded-2xl hover:brightness-110 active:border-b-0 active:translate-y-1 transition-all shadow-xl flex items-center justify-center gap-3 group"
            >
               {loading ? <Loader2 className="animate-spin" /> : (
                 <>
                   {mode === 'LOGIN' ? 'JOGAR AGORA' : mode === 'REGISTER' ? 'CRIAR CONTA' : 'ENVIAR LINK'}
                   <ArrowRight size={24} strokeWidth={4} className="group-hover:translate-x-1 transition-transform"/>
                 </>
               )}
            </button>

          </form>

          {/* Links Section */}
          <div className="mt-6 flex flex-col gap-3 text-center">
             {mode === 'LOGIN' && (
                 <>
                    <button onClick={() => setMode('REGISTER')} className="text-sm font-bold text-slate-400 hover:text-indigo-500 transition-colors uppercase tracking-wide">
                       Não tem conta? <span className="text-indigo-500">Criar Grátis</span>
                    </button>
                    <button onClick={() => setMode('RECOVERY')} className="text-xs font-bold text-slate-300 hover:text-indigo-400 transition-colors">
                       Esqueci a senha
                    </button>
                 </>
             )}
             {(mode === 'REGISTER' || mode === 'RECOVERY') && (
                 <button onClick={() => setMode('LOGIN')} className="text-sm font-bold text-indigo-500 hover:text-indigo-600 transition-colors uppercase tracking-wide">
                    Voltar para Login
                 </button>
             )}
          </div>

        </div>
        
        <p className="mt-8 text-white/80 font-bold text-xs uppercase tracking-widest drop-shadow-md">
            v 1.3 • Alquimia Divertida
        </p>

      </div>
    </div>
  );
}