// App.tsx - Gateway ONLY, NO Supabase
import { ResilienceBanner } from './components/system/ResilienceBanner';
import { installFrontendPerformanceObservers } from './lib/frontendObservability';
import { useEffect, useState, useCallback, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useStore, apiClient } from './store/useStore';
import { parseLiveDashboard } from './lib/contracts';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { CommandBar } from './components/layout/CommandBar';
import { PWAController } from './components/pwa/PWAController';
// ✅ NO Supabase import
import { LoginPage } from './pages/Auth/LoginPage';
import { PAGE_BY_ID, resolvePageId, isPageVisible } from './pages/registry';
import { ErrorBoundary } from './components/system/ErrorBoundary';
import { SyncHealthStrip } from './components/system/SyncHealthStrip';
import { GlobalConfirmHost } from './components/system/GlobalConfirmHost';
import { AuthorityStateBar } from './components/system/AuthorityStateBar';
import { CommandAuthorityStatus } from './components/system/CommandAuthorityStatus';
import { OperatorContextBar } from './components/system/OperatorContextBar';
import { OperatorInspector } from './components/system/OperatorInspector';
import { InvestigationWorkspace } from './components/system/InvestigationWorkspace';
import { CommandConsole } from './components/system/CommandConsole';
import { OperatorMissionCenter } from './components/system/OperatorMissionCenter';
import { FrontendErrorBoundary } from './components/system/FrontendErrorBoundary';
import { useOperatorWorkspaceStore } from './store/useOperatorWorkspaceStore';

export default function App() {
  const {
    currentPage,
    isAuthenticated,
    setIsAuthenticated,
    setCredentialSession,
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
  const focusMode = useOperatorWorkspaceStore((s) => s.focusMode);
  const density = useOperatorWorkspaceStore((s) => s.density);

  useEffect(() => installFrontendPerformanceObservers(), []);

  // ─── Auth via Gateway ONLY ───
  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        console.log('🔐 Initializing auth via Gateway...');
        
        // ✅ Check session via Gateway
        const gateway = await apiClient.get<{ 
          status: string; 
          scopes?: string[]; 
          role?: string; 
          workspaceId?: string;
        }>('/auth/session');
        
        const isActive = gateway?.status === 'active';
        console.log('🔐 Gateway session status:', gateway?.status);
        
        if (isActive) {
          setCredentialSession({ 
            status: 'active', 
            scopes: gateway.scopes || [], 
            role: gateway.role as any, 
            workspaceId: gateway.workspaceId 
          });
        }
        
        if (mounted) {
          setIsAuthenticated(isActive);
          setIsAuthLoading(false);
          console.log('🔐 Auth complete, isAuthenticated:', isActive);
        }
      } catch (err) {
        console.warn('[Auth] Gateway session failed:', err);
        if (mounted) {
          setIsAuthenticated(false);
          setIsAuthLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      mounted = false;
    };
  }, [setIsAuthenticated, setCredentialSession]);

  // ─── Live telemetry ───
  const syncLiveStats = useCallback(async () => {
    try {
      const stats = await apiClient.get('/dashboard/live');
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
        apiClient.get('/metrics').catch(() => null),
        apiClient.get('/metrics/resources').catch(() => null),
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
        console.log('📦 Bootstrapping domain data...');
        const [wf, guardianIssues, councilMembers, councilStats] = await Promise.all([
          apiClient.get<{ workflows: any[] }>('/workflows').catch(() => null),
          apiClient.get<{ issues: any[] }>('/guardian/issues').catch(() => null),
          apiClient.get<{ members: any[] }>('/council/members').catch(() => null),
          apiClient.get<{ activeProposal: any; active_proposal: any }>('/council/stats').catch(() => null),
        ]);
        if (cancelled) return;

        console.log('📦 Domain data loaded');

        if (wf) {
          const list = (wf as any).workflows || (wf as any).items || (wf as any).data || (Array.isArray(wf) ? wf : []);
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
                type: i.type || 'security',
                severity: (i.severity || 'medium') as any,
                status: (i.status || 'investigating') as any,
                description: i.title || i.message || i.description || 'Incident',
                detectedAt: i.detected_at || i.detectedAt || new Date().toISOString(),
                source: i.source || i.vector || 'guardian',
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
    const interval = setInterval(bootstrap, 30000);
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
          <p className="text-sm text-slate-400 mb-4">{typeof authError === 'string' ? authError : authError?.message || authError?.error || 'Authentication error'}</p>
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
      <AuthorityStateBar />
      <CommandAuthorityStatus />
      <OperatorContextBar />
      <OperatorInspector />
      <FrontendErrorBoundary fallbackLabel="Investigation workspace unavailable">
        <InvestigationWorkspace />
      </FrontendErrorBoundary>
      <ResilienceBanner />
      <CommandConsole />
      <OperatorMissionCenter />

      {telemetryError && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-400 px-4 py-2 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>TELEMETRY LINK DEGRADED — retrying backend…</span>
        </div>
      )}

      <div className={"flex-1 flex flex-col md:flex-row w-full min-h-0 " + (focusMode ? 'kdo-focus-mode' : '') + ` kdo-density-${density}`}>
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0">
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

      <MobileBottomNav />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0d111b] border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.2)] font-mono text-xs text-slate-100 sm:max-w-md pb-[max(0.75rem,env(safe-area-inset-bottom))]"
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
