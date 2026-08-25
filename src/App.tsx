import { useEffect, useState, useCallback, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useStore } from './store/useStore';
import { api } from './lib/apiClient';
import { parseLiveDashboard } from './lib/contracts';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { CommandBar } from './components/layout/CommandBar';
import { PWAController } from './components/pwa/PWAController';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { LoginPage } from './pages/Auth/LoginPage';
import { PAGE_BY_ID, resolvePageId, isPageVisible } from './pages/registry';
import { ErrorBoundary } from './components/system/ErrorBoundary';
import { SyncHealthStrip } from './components/system/SyncHealthStrip';
import { GlobalConfirmHost } from './components/system/GlobalConfirmHost';

/**
 * KDO Control Plane shell — pure projector host.
 * Pages are lazy-loaded from the registry; no seeded data lives here.
 */
export default function App() {
  const {
    currentPage,
    isAuthenticated,
    setIsAuthenticated,
    toastMessage,
    hideToast,
    updateLiveStats,
    setIsUsingLiveBackendData,
    setWorkflows,
    setIncidents,
    setCouncilMembers,
    setActiveProposal,
  } = useStore();

  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [telemetryError, setTelemetryError] = useState(false);

  // ─── Auth ───
  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        if (!isSupabaseConfigured) {
          console.warn('[Auth] Supabase not configured — login required once credentials are set.');
          if (mounted) {
            setIsAuthenticated(false);
            setIsAuthLoading(false);
          }
          return;
        }

        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();
        if (error) {
          console.error('[Auth] Session fetch failed:', error.message);
          if (mounted) setAuthError(error.message);
        }
        if (mounted) {
          setIsAuthenticated(!!session);
          setIsAuthLoading(false);
        }
      } catch (err) {
        console.error('[Auth] Unexpected error:', err);
        if (mounted) {
          setAuthError(err instanceof Error ? err.message : 'Auth failed');
          setIsAuthLoading(false);
        }
      }
    };

    initAuth();

    let subscription: { unsubscribe: () => void } | null = null;
    if (isSupabaseConfigured) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (mounted) {
          setIsAuthenticated(!!session);
          setAuthError(null);
        }
      });
      subscription = data.subscription;
    }

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [setIsAuthenticated]);

  // ─── Live telemetry ───
  const syncLiveStats = useCallback(async () => {
    try {
      const stats = await api.getDashboardLive();
      if (stats) {
        updateLiveStats(stats);
        setIsUsingLiveBackendData(true);
        setTelemetryError(false);
        return;
      }
    } catch (err) {
      console.warn('[Telemetry] /dashboard/live failed:', err instanceof Error ? err.message : err);
    }

    try {
      const [metrics, resources] = await Promise.all([
        api.getMetrics().catch(() => null),
        api.getMetricsResources().catch(() => null),
      ]);
      if (metrics || resources) {
        const parsed = parseLiveDashboard({
          ...(metrics || {}),
          metrics: {
            ...((metrics as any)?.metrics || metrics || {}),
            resources: (resources as any)?.resources || resources || (metrics as any)?.resources,
          },
        });
        if (parsed) updateLiveStats(parsed);
        else updateLiveStats({ ...(metrics || {}), metrics: { resources } });
        setIsUsingLiveBackendData(true);
        setTelemetryError(false);
        return;
      }
    } catch (err) {
      console.warn('[Telemetry] metrics fallback failed:', err instanceof Error ? err.message : err);
    }

    setIsUsingLiveBackendData(false);
    setTelemetryError(true);
  }, [updateLiveStats, setIsUsingLiveBackendData]);

  useEffect(() => {
    if (!isAuthenticated) return;
    syncLiveStats();
    const interval = setInterval(syncLiveStats, 5000);
    return () => clearInterval(interval);
  }, [isAuthenticated, syncLiveStats]);

  // ─── Domain bootstrap ───
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const [wf, guardianIssues, councilMembers, councilStats] = await Promise.all([
          api.getWorkflows().catch(() => null),
          api.getGuardianIssues().catch(() => null),
          api.getCouncilMembers().catch(() => null),
          api.getCouncilStats().catch(() => null),
        ]);
        if (cancelled) return;

        if (wf) {
          const list =
            (wf as any).workflows ||
            (wf as any).items ||
            (wf as any).data ||
            (Array.isArray(wf) ? wf : []);
          if (Array.isArray(list)) setWorkflows(list);
        }

        if (guardianIssues) {
          const list = Array.isArray(guardianIssues)
            ? guardianIssues
            : (guardianIssues as any).issues || (guardianIssues as any).data || [];
          if (Array.isArray(list) && list.length) {
            setIncidents(
              list.map((i: any, idx: number) => ({
                id: String(i.id ?? idx),
                title: i.title || i.message || i.description || 'Incident',
                severity: (i.severity || 'medium') as any,
                status: (i.status || 'investigating') as any,
                vector: i.vector || i.source || 'guardian',
                affectedNodes: i.affected_nodes || i.affectedNodes || 0,
                detectedAt: i.detected_at || i.detectedAt || new Date().toISOString(),
                mttr: i.mttr || '—',
                aiSuggestedAction: i.ai_suggested_action || i.suggestion || '',
              }))
            );
          }
        }

        if (councilMembers) {
          const list = Array.isArray(councilMembers)
            ? councilMembers
            : (councilMembers as any).members || (councilMembers as any).data || [];
          if (Array.isArray(list)) setCouncilMembers(list);
        }

        if ((councilStats as any)?.active_proposal || (councilStats as any)?.activeProposal) {
          setActiveProposal(
            (councilStats as any).active_proposal || (councilStats as any).activeProposal
          );
        }
      } catch (err) {
        console.warn('[Bootstrap] domain load failed:', err);
      }
    };

    bootstrap();
    const interval = setInterval(bootstrap, 30_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isAuthenticated, setWorkflows, setIncidents, setCouncilMembers, setActiveProposal]);

  // ─── Loading / auth gates ───
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#05060b] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="animate-spin w-12 h-12 border-2 border-cyan-400 border-t-transparent rounded-full" />
          </div>
          <span className="font-mono text-xs text-slate-400 tracking-wider">
            INITIALIZING CONTROL PLANE...
          </span>
        </div>
      </div>
    );
  }

  if (authError && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#05060b] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0d111b] border border-red-500/30 rounded-2xl p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-white mb-2">Authentication Error</h2>
          <p className="text-sm text-slate-400 mb-4">{authError}</p>
          <button
            onClick={() => {
              setAuthError(null);
              window.location.reload();
            }}
            className="px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/20 cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  const rawId = resolvePageId(currentPage);
  const pageId = isPageVisible(rawId) ? rawId : 'dashboard';
  const pageDef = PAGE_BY_ID[pageId] || PAGE_BY_ID.dashboard;
  const PageComponent = pageDef.component;

  return (
    <div className="min-h-screen bg-[#05060b] text-slate-100 flex flex-col selection:bg-cyan-500/30 selection:text-cyan-200">
      <PWAController />
      <GlobalConfirmHost />
      <CommandBar />
      <Navbar />
      <SyncHealthStrip />

      {telemetryError && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-400 px-4 py-2 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>TELEMETRY LINK DEGRADED — retrying backend…</span>
        </div>
      )}

      <div className="flex-1 flex flex-col md:flex-row w-full min-h-0">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
          <ErrorBoundary fallbackTitle={`Failed to render ${pageDef.label}`}>
            <Suspense
              fallback={
                <div className="flex-1 flex items-center justify-center font-mono text-xs text-slate-500">
                  Loading {pageDef.label}…
                </div>
              }
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={pageId}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  className="flex-1 w-full"
                >
                  <PageComponent />
                </motion.div>
              </AnimatePresence>
            </Suspense>
          </ErrorBoundary>
        </div>
      </div>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0d111b] border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.2)] font-mono text-xs text-slate-100 max-w-md"
          >
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="flex-1 leading-snug">{toastMessage}</span>
            <button
              onClick={hideToast}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
