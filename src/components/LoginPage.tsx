import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Bot, 
  User, 
  Mail, 
  Lock, 
  ShieldAlert, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  Info,
  ChevronDown,
  ChevronUp,
  Briefcase,
  ExternalLink,
  Ticket
} from 'lucide-react';
import { UserAccount, UserRole } from '../types';

interface LoginPageProps {
  users: UserAccount[];
  onSelectUser: (user: UserAccount) => void;
}

export default function LoginPage({ users, onSelectUser }: LoginPageProps) {
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showDirectory, setShowDirectory] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const enteredUser = usernameInput.trim().toLowerCase();
    const enteredPass = passwordInput;

    if (!enteredUser) {
      setErrorMessage('Please provide your corporate username or work email address.');
      return;
    }

    if (!enteredPass) {
      setErrorMessage('Please enter your identity access password.');
      return;
    }

    // Secure workspace password check
    if (enteredPass !== 'password123') {
      setErrorMessage('Authentication Failed: Invalid access code / password. For security testing in this sandbox, please use password123 as the generic master password.');
      return;
    }

    // Match by email, username prefix (before '@'), or full lowercase name
    const matchedUser = users.find(u => {
      const emailLower = u.email.toLowerCase();
      const prefix = emailLower.split('@')[0];
      const nameLower = u.name.toLowerCase();
      
      return (
        emailLower === enteredUser ||
        prefix === enteredUser ||
        nameLower === enteredUser
      );
    });

    if (matchedUser) {
      onSelectUser(matchedUser);
    } else {
      setErrorMessage('Identity Resolution Error: The email or username specified is not registered in our enterprise directory ledger. Expand the Directory Ledger below to view registered employees.');
    }
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN: return 'SYSTEM ADMIN';
      case UserRole.IT_MANAGER: return 'IT MANAGER';
      case UserRole.SUPPORT_AGENT: return 'SUPPORT AGENT';
      case UserRole.EMPLOYEE: return 'EMPLOYEE';
      default: return 'USER';
    }
  };

  return (
    <div className="min-h-screen bg-[#090f1d] text-slate-100 flex flex-col justify-between font-sans relative" id="login-viewport">
      
      {/* Centered Login Panel */}
      <div className="w-full max-w-lg mx-auto px-6 py-12 md:py-20 flex-1 flex flex-col justify-center items-center z-10">
        
        {/* Portal Branding */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 bg-[#111827] border border-blue-500/30 rounded-xl flex items-center justify-center text-blue-500 shadow-lg shadow-blue-500/5 hover:border-blue-500/50 transition-colors">
            <Ticket className="w-6 h-6 stroke-[1.5]" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white font-sans mt-3">
            IT Help Desk
          </h1>
          <p className="text-xs text-slate-400 font-sans tracking-normal font-light">
            Sign in to your account
          </p>
        </div>

        {/* Secure Form Panel */}
        <div className="w-full bg-[#111827]/90 border border-slate-800/60 rounded-2xl p-8 shadow-2xl flex flex-col gap-6">
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            
            {/* Username/Email Input */}
            <div className="space-y-1.5 text-left">
              <label htmlFor="login-username" className="block text-xs font-semibold text-slate-200">
                Username
              </label>
              <input
                type="text"
                id="login-username"
                placeholder=""
                value={usernameInput}
                onChange={(e) => {
                  setUsernameInput(e.target.value);
                  setErrorMessage(null);
                }}
                className="w-full bg-[#1e293b]/40 border border-slate-800/80 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans"
                autoComplete="username"
                required
              />
            </div>

            {/* Password Input */}
            <div className="space-y-1.5 text-left">
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-200">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="login-password"
                  placeholder=""
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="w-full bg-[#1e293b]/40 border border-slate-800/80 rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error Message Box */}
            {errorMessage && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-xs text-rose-300 flex gap-2 w-full leading-normal">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="text-[11px]">{errorMessage}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full bg-[#2563eb] hover:bg-blue-600 text-white py-2.5 px-4 rounded-lg text-xs font-bold tracking-wide transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer border-0 mt-2"
            >
              <span>Sign In</span>
            </button>
          </form>
        </div>

        {/* SECURE DIRECTORY LEDGER (EXPANDABLE) */}
        <div className="w-full mt-4">
          <button
            type="button"
            onClick={() => setShowDirectory(!showDirectory)}
            className="w-full flex items-center justify-between px-3 py-2 bg-[#111827]/40 border border-slate-800/50 rounded-xl text-[9px] font-bold text-slate-450 uppercase tracking-widest hover:text-white hover:bg-slate-900/50 transition-colors cursor-pointer"
          >
            <span>📑 READ-ONLY CORPORATE DIRECTORY LEDGER (SIMULATION AID)</span>
            {showDirectory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showDirectory && (
            <motion.div 
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-2.5 bg-[#111827] border border-slate-800 rounded-xl p-3 max-h-56 overflow-y-auto space-y-2 text-slate-350 shadow-xl text-left"
            >
              <p className="text-[10px] text-slate-500 italic pb-1 border-b border-slate-800">
                Under company security protocols, user profiles are listed below for simulation convenience. Select any of these credentials to login. Password is <code className="text-emerald-400 font-bold font-mono">password123</code>.
              </p>
              
              <div className="divide-y divide-slate-800/60">
                {users.map((u) => {
                  const roleLabel = getRoleLabel(u.role);
                  let roleColor = 'text-slate-400 border-slate-700 bg-slate-800/30';
                  if (u.role === UserRole.ADMIN) roleColor = 'text-rose-400 border-rose-900/40 bg-rose-950/20';
                  else if (u.role === UserRole.IT_MANAGER) roleColor = 'text-indigo-400 border-indigo-900/40 bg-indigo-950/20';
                  else if (u.role === UserRole.SUPPORT_AGENT) roleColor = 'text-purple-400 border-purple-900/40 bg-purple-950/20';

                  return (
                    <div key={u.id} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-left group">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-white uppercase tracking-tight">{u.name}</span>
                          <span className={`px-1.5 py-0.2 rounded text-[7.5px] font-black uppercase tracking-wider border ${roleColor}`}>
                            {roleLabel}
                          </span>
                        </div>
                        <div className="text-[9.5px] text-slate-500 font-mono mt-0.5 flex items-center gap-2">
                          <span>Email/Username: <code className="text-slate-405">{u.email}</code></span>
                          <span className="text-slate-700">•</span>
                          <span>Prefix: <code className="text-indigo-400 font-bold">{u.email.split('@')[0]}</code></span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUsernameInput(u.email.split('@')[0]);
                          setPasswordInput('password123');
                          setErrorMessage(null);
                        }}
                        className="self-start sm:self-auto text-[8.5px] px-2 py-1 rounded bg-[#1e293b]/40 text-slate-400 hover:bg-indigo-650 hover:text-white border border-slate-800 hover:border-indigo-600 transition-all font-mono tracking-widest uppercase flex items-center gap-1 cursor-pointer"
                      >
                        <span>USE KEY</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </div>

      </div>

      {/* Footer System Audit */}
      <div className="w-full bg-[#090f1d] border-t border-slate-900/60 py-3 text-center z-10 text-[9px] font-mono text-slate-600 tracking-wider">
        IT SECURITY CONTROL • COMPLIANT WITH STANDARD DISCLOSURE PROTOCOLS • SECURE IDENTITY GATEWAY
      </div>

    </div>
  );
}
