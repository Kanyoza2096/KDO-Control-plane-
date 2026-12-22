// src/pages/Auth/LoginPage.tsx
import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import { apiClient } from '../../store/useStore';
import { Shield, Sparkles, Lock, Mail, ArrowRight, Terminal, ShieldCheck } from 'lucide-react';
import { TactileSurface } from '../../components/ui/CommandPrimitives';

interface LoginPageProps {
  onLoginSuccess: () => void | Promise<void>;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Email and password are required');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      // KCPG is the only browser-facing authentication boundary. It forwards
      // credentials over its authenticated service channel to KDO, which
      // validates the human identity and resolves workspace/platform authority.
      await apiClient.post('/auth/session', { email: email.trim().toLowerCase(), password });
      // Workspace authorization, role, scopes, and identity are resolved from
      // the authoritative Gateway session after login.
      localStorage.removeItem('auth_token');
      localStorage.removeItem('master_token');
      localStorage.removeItem('x-api-key');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      await onLoginSuccess();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#03060d] text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Precision radial ambient lighting (cyan/slate midnight palette) */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] bg-cyan-500/[0.07] rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[420px] h-[420px] bg-sky-500/[0.05] rounded-full blur-[110px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md relative z-10 space-y-7"
      >
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/15 to-sky-500/10 border border-cyan-400/25 shadow-[0_0_32px_rgba(34,211,238,0.16)] relative">
            <Shield className="w-8 h-8 text-cyan-300" />
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#03060d] bg-emerald-400/90">
              <ShieldCheck className="w-2.5 h-2.5 text-[#03060d]" />
            </span>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300/80">
              AUTHORITY BOUNDARY · KCPG GATEWAY
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white font-mono">
              K.D.O <span className="text-cyan-400 font-light">CORE</span>
            </h1>
            <p className="text-sm text-slate-400">
              The Organisational Intelligence Operating System
            </p>
          </div>
        </div>

        {/* Card */}
        <TactileSurface className="p-7 sm:p-8 rounded-2xl bg-[#080f1c]/90 border border-slate-700/40 backdrop-blur-xl shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-400">
              Secure Session Authentication
            </span>
            <Terminal className="w-4 h-4 text-cyan-400" />
          </div>

          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono"
            >
              {errorMsg}
            </motion.div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="kdo-login-email" className="text-xs font-mono text-slate-300">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  id="kdo-login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@kanyoza.internal"
                  autoComplete="username"
                  className="w-full bg-[#040811] border border-slate-800 rounded-xl px-10 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 font-mono transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="kdo-login-password" className="text-xs font-mono text-slate-300">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  id="kdo-login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  className="w-full bg-[#040811] border border-slate-800 rounded-xl px-10 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 font-mono transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 hover:from-cyan-400 hover:to-sky-500 text-slate-950 font-mono text-sm font-semibold shadow-[0_0_24px_rgba(34,211,238,0.22)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <Sparkles className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Authenticate Session</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Info about auth methods */}
          <div className="text-center pt-1">
            <p className="text-[10px] font-mono text-slate-500">
              Gateway session authentication · HttpOnly cookie
            </p>
          </div>
        </TactileSurface>

        {/* Footer info */}
        <div className="text-center text-[11px] font-mono text-slate-500 space-y-1">
          <p>Protected by KCPG Gateway Security</p>
          <p className="text-slate-600">Control plane projects live backend state only — no simulated data</p>
        </div>
      </motion.div>
    </div>
  );
}
