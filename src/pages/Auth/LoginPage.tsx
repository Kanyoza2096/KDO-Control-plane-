// src/pages/Auth/LoginPage.tsx
import { useState, FormEvent } from 'react';
import { apiClient } from '../../store/useStore';
import { getIdentityProviderConfigStatus, signInForGateway } from '../../lib/supabase';
import { Shield, Sparkles, Lock, Mail, ArrowRight, Terminal } from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: () => void | Promise<void>;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const identityConfig = getIdentityProviderConfigStatus();

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Email and password are required');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      // Authenticate the human with the identity provider first. The Gateway
      // then resolves the user's workspace membership/role and derives scopes
      // from that role. No role or scope is supplied by the browser.
      const credential = await signInForGateway(email.trim().toLowerCase(), password);
      await apiClient.post('/auth/session', { credential });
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
    <div className="min-h-screen bg-[#030408] text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
            <Shield className="w-8 h-8 text-cyan-400" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white font-mono">
            KANYOZA <span className="text-cyan-400 font-light">CORE</span>
          </h1>
          <p className="text-sm text-slate-400 font-mono">
            Autonomous Multi-Agent Infrastructure & Cloud Telemetry
          </p>
        </div>

        {/* Card */}
        <div className="p-8 rounded-3xl bg-[#0d111b]/80 border border-slate-800 backdrop-blur-xl shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Secure Sign-In
            </span>
            <Terminal className="w-4 h-4 text-cyan-400" />
          </div>

          {!identityConfig.configured && (
            <div role="alert" className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs font-mono space-y-1">
              <p className="font-semibold">Identity provider configuration required</p>
              <p>{identityConfig.problem}</p>
              <p className="text-amber-100/70">This is a deployment/build configuration issue, not an email or password error.</p>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono">
              {typeof errorMsg === 'string' ? errorMsg : errorMsg?.message || 'Authentication failed'}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-300">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@kanyoza.internal"
                  className="w-full bg-[#05060b] border border-slate-800 rounded-xl px-10 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-300">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#05060b] border border-slate-800 rounded-xl px-10 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-mono text-sm font-medium shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
          <div className="text-center pt-2">
            <p className="text-[10px] font-mono text-slate-600">
              Gateway session authentication · HttpOnly cookie
            </p>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-[11px] font-mono text-slate-500 space-y-1">
          <p>Protected by KCPG Gateway Security</p>
          <p className="text-slate-600">Control plane projects live backend state only — no simulated data</p>
        </div>
      </div>
    </div>
  );
}
