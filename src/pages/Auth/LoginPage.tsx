// src/pages/Auth/LoginPage.tsx
import { useState, FormEvent } from 'react';
import { apiClient, APIError } from '../../store/useStore';
import { Shield, Sparkles, Lock, Mail, ArrowRight, Terminal } from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      if (isSignUp) {
        // Sign up via Gateway
        const response = await apiClient.post<{ 
          status: string; 
          message: string;
          user?: any;
        }>('/auth/signup', {
          email,
          password,
        });
        
        if (response.status === 'success' || response.message) {
          setInfoMsg(response.message || 'Account created! Please sign in.');
          setIsSignUp(false);
          setPassword('');
        } else {
          throw new Error('Signup failed');
        }
      } else {
        // Sign in via Gateway
        const response = await apiClient.post<{ 
          token: string; 
          user: any;
          status: string;
          role?: string;
          workspaceId?: string;
        }>('/auth/login', {
          email,
          password,
        });

        if (response.token) {
          // Store token and user data
          apiClient.setToken(response.token);
          localStorage.setItem('auth_token', response.token);
          if (response.user) {
            localStorage.setItem('user', JSON.stringify(response.user));
          }
          if (response.workspaceId) {
            localStorage.setItem('workspace_id', response.workspaceId);
          }
          
          // Call success callback
          onLoginSuccess();
        } else {
          throw new Error('No token returned from gateway');
        }
      }
    } catch (err: any) {
      console.error('[Login] Error:', err);
      
      // Better error message extraction
      if (err instanceof APIError) {
        // APIError has structured error data
        const errorData = err.data;
        if (errorData && typeof errorData === 'object') {
          setErrorMsg(
            errorData.message || 
            errorData.error || 
            errorData.detail || 
            err.message || 
            'Authentication failed'
          );
        } else if (typeof errorData === 'string') {
          setErrorMsg(errorData);
        } else {
          setErrorMsg(err.message || 'Authentication failed');
        }
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Authentication failed');
      }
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
              {isSignUp ? 'Create Account' : 'Secure Sign-In'}
            </span>
            <Terminal className="w-4 h-4 text-cyan-400" />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono">
              {typeof errorMsg === 'string' ? errorMsg : errorMsg?.message || 'Authentication failed'}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-300">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  required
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
                  required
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
                  <span>{isSignUp ? 'Create Account' : 'Authenticate Session'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Create one"}
            </button>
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
