import { normalizeGatewaySession } from './lib/sessionContract';
import { getCommandCenterSituation } from './lib/commandCenter';
// App.tsx - Gateway ONLY, NO Supabase
import { ResilienceBanner } from './components/system/ResilienceBanner';
import { installFrontendPerformanceObservers } from './lib/frontendObservability';
import { subscribeToAuthoritativeSessionRefresh } from './lib/sessionAuthoritySync';
import { useEffect, useState, useCallback, Suspense } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useStore, apiClient } from './store/useStore';
import { parseLiveDashboard } from './lib/contracts';
import { hasDashboardEvidence } from './lib/observability';
import { cn } from './lib/utils';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { CommandBar } from './components/layout/CommandBar';
import { PWAController } from './components/pwa/PWAController';
// ✅ NO Supabase import
import { LoginPage } from './pages/Auth/LoginPage';
import { PAGE_BY_ID, resolvePageId, isPageVisible } from './pages/registry';
import { ErrorBoundary } from './components/system/ErrorBoundary';
import { SyncHealthStrip } from './components/system/SyncHealthStrip';
import { SystemPulse } from './components/system/SystemPulse';
import { RouteTruthBar } from './components/system/RouteTruthBar';
import { GlobalConfirmHost } from './components/system/GlobalConfirmHost';
import { AuthorityStateBar } from './components/system/AuthorityStateBar';
import { CommandAuthorityStatus } from './components/system/CommandAuthorityStatus';
import { OperatorContextBar } from './components/system/OperatorContextBar';
import { OperatorInspector } from './components/system/OperatorInspector';
import { InvestigationWorkspace } from './components/system/InvestigationWorkspace';
import { CommandConsole } from './components/system/CommandConsole';
import { OperatorMissionCenter } from './components/system/OperatorMissionCenter';
import { SkipNavigation } from './components/system/SkipNavigation';
import { FrontendErrorBoundary } from './components/system/FrontendErrorBoundary';
import { ShortcutMatrixModal } from './components/system/ShortcutMatrixModal';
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
  // Bounded, candid boot: staged status text + a retry escape hatch so a slow
  // or unreachable gateway never traps the operator on a frozen spinner.
  const [bootStage, setBootStage] = useState<'contacting' | 'session' | 'slow'>('contacting');
  const [bootNonce, setBootNonce] = useState(0);

  const applyOrganismEvidence = useCallback((payload: any) => {
    const organism = payload?.organism || payload?.vitals?.organism || payload?.metrics?.organism;
    // Accept both UI-oriented status/health and Python life_status (ALIVE/STOPPED/NOT_BORN).
    const status = String(
      organism?.status ||
      organism?.health ||
      organism?.life_status ||
      payload?.organism_status ||
      payload?.life_status ||
      ''
    ).toLowerCase();
    if (!status) return;
    useStore.getState().setAuthorityEvidence?.({
      organism: ['healthy', 'ready', 'ok', 'operational', 'online', 'alive'].includes(status) ? 'healthy' :
        ['unreachable', 'offline', 'disconnected', 'down', 'stopped'].includes(status) ? 'unreachable' :
        // not_born / unknown → unknown posture (runtime not established yet)
        'unknown',
    });
  }, []);
  const focusMode = useOperatorWorkspaceStore((s) => s.focusMode);
  const density = useOperatorWorkspaceStore((s) => s.density);
  const telemetryHudOpen = useOperatorWorkspaceStore((s) => s.telemetryHudOpen);
  const shortcutsOpen = useOperatorWorkspaceStore((s) => s.shortcutsOpen);
  const setShortcutsOpen = useOperatorWorkspaceStore((s) => s.setShortcutsOpen);

  useEffect(() => installFrontendPerformanceObservers(), []);

  useEffect(() => {
    const onToggleShortcuts = () => setShortcutsOpen(true);
    window.addEventListener('kdo:toggle-shortcuts', onToggleShortcuts);
    return () => window.removeEventListener('kdo:toggle-shortcuts', onToggleShortcuts);
  }, [setShortcutsOpen]);

  // ─── Auth via Gateway ONLY ───
  useEffect(() => {
    let mounted = true;
    let slowTimer: number | undefined;

    const initAuth = async () => {
      setBootStage('contacting');

      // If the gateway takes unusually long, say so instead of leaving the
      // operator staring at an unchanging spinner.
      slowTimer = window.setTimeout(() => {
        if (mounted) setBootStage('slow');
      }, 9000);

      try {
        console.log('🔐 Initializing auth via Gateway...');
        setBootStage('session');

        // Bound the boot: a hung gateway must not trap the operator on the
        // initializing screen for the client's full 30s default.
        const gateway = normalizeGatewaySession(
          await Promise.race([
            apiClient.get('/auth/session'),
            new Promise((_, reject) =>
              window.setTimeout(() => reject(new Error('Gateway did not respond within 15s')), 15000)
            ),
          ])
        );

        const isActive = gateway.status === 'active';
        console.log('🔐 Gateway session status:', gateway?.status);

        if (isActive) {
          setCredentialSession({
            status: 'active',
            scopes: gateway.scopes || [],
            role: gateway.role as any,
            workspaceId: gateway.workspaceId,
            principalId: gateway.principalId,
          });
        } else {
          // An inactive gateway session is authoritative. Clear the local
          // projector rather than leaving stale role/workspace state visible.
          setCredentialSession({ status: gateway.status === 'revoked' ? 'revoked' : 'expired', scopes: [] });
        }

        if (mounted) {
          setIsAuthenticated(isActive);
          setIsAuthLoading(false);
          console.log('🔐 Auth complete, isAuthenticated:', isActive);
        }
      } catch (err) {
        console.warn('[Auth] Gateway session failed:', err);
        if (mounted) {
          // Be candid: a gateway we could not reach is an error with a retry,
          // not a silent drop to the login screen.
          setIsAuthenticated(false);
          setAuthError(err instanceof Error ? err.message : 'Unable to reach the gateway');
          setIsAuthLoading(false);
        }
      } finally {
        if (slowTimer) window.clearTimeout(slowTimer);
      }
    };

    initAuth();

    return () => {
      mounted = false;
      if (slowTimer) window.clearTimeout(slowTimer);
    };
  }, [setIsAuthenticated, setCredentialSession, bootNonce]);

  // ─── Authoritative session freshness ───
  // Keep an open Command Center synchronized with gateway role/scope/workspace
  // changes made in another tab, session, or administrative surface. The
  // browser is only a projector: it never upgrades itself from stale state.
  useEffect(() => {
    if (!isAuthenticated) return;

    let mounted = true;
    let refreshing = false;

    const refreshAuthoritativeSession = async () => {
      if (!mounted || refreshing) return;
      refreshing = true;
      try {
        const session = normalizeGatewaySession(await apiClient.get('/auth/session'));

        if (!mounted) return;
        const active = session.status === 'active';
        setCredentialSession({
          status: active ? 'active' : (session.status === 'revoked' ? 'revoked' : 'expired'),
          scopes: active ? (session.scopes || []) : [],
          role: active ? session.role : 'viewer',
          workspaceId: active ? session.workspaceId : undefined,
          principalId: active ? session.principalId : undefined,
        });
        setIsAuthenticated(active);
      } catch (error) {
        // A 401 is already handled centrally by apiClient and clears the
        // authoritative projector. Transient network errors must not invent
        // a logout or privilege change.
        if (error instanceof Error && /401/.test(error.message)) {
          setIsAuthenticated(false);
        }
      } finally {
        refreshing = false;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void refreshAuthoritativeSession();
    };

    const onFocus = () => void refreshAuthoritativeSession();
    const onCrossTabSessionChange = () => void refreshAuthoritativeSession();
    const interval = window.setInterval(() => void refreshAuthoritativeSession(), 60_000);
    const unsubscribeCrossTab = subscribeToAuthoritativeSessionRefresh(onCrossTabSessionChange);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      unsubscribeCrossTab();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, [isAuthenticated, setCredentialSession, setIsAuthenticated]);

  // ─── Live telemetry ───
  const syncLiveStats = useCallback(async () => {
    const markRestReachable = () => {
      const state = useStore.getState();
      state.setDataChannelStatus?.({
        ...state.dataChannelStatus,
        restPolling: 'healthy',
      });
      state.setAuthorityEvidence?.({
        rest: 'healthy',
        authenticated: state.credentialStatus === 'active',
        authorized: Boolean(state.workspaceId && state.credentialScopes.length),
      });
    };

    const markTelemetryFresh = () => {
      setIsUsingLiveBackendData(true);
      useStore.getState().setAuthorityEvidence?.({ telemetry: 'fresh' });
      setTelemetryError(false);
    };

    const markTelemetryUnavailable = () => {
      setIsUsingLiveBackendData(false);
      useStore.getState().setAuthorityEvidence?.({ telemetry: 'stale' });
      setTelemetryError(true);
    };

    try {
      const stats = await apiClient.get('/dashboard/live');
      if (stats !== null && stats !== undefined) {
        markRestReachable();
        if (hasDashboardEvidence(stats)) {
          updateLiveStats(stats);
          applyOrganismEvidence(stats);
          markTelemetryFresh();
          return;
        }
      }
    } catch (err) {
      console.warn(
        '[Telemetry] /dashboard/live failed:',
        err instanceof Error ? err.message : err
      );
    }

    try {
      const [metrics, resources] = await Promise.all([
        apiClient.get('/metrics').catch(() => null),
        apiClient.get('/metrics/resources').catch(() => null),
      ]);
      const hasMetricsResponse = metrics !== null || resources !== null;
      if (hasMetricsResponse) {
        const metricsRecord = metrics && typeof metrics === 'object' && !Array.isArray(metrics)
          ? metrics as Record<string, any>
          : {};
        const resourcesRecord = resources && typeof resources === 'object' && !Array.isArray(resources)
          ? resources as Record<string, any>
          : {};
        const nestedMetrics = metricsRecord.metrics && typeof metricsRecord.metrics === 'object'
          ? metricsRecord.metrics
          : metricsRecord;
        const parsed = parseLiveDashboard({
          ...metricsRecord,
          metrics: {
            ...nestedMetrics,
            resources: resourcesRecord.resources || resources || metricsRecord.resources,
          },
        });

        markRestReachable();
        if (parsed && hasDashboardEvidence(parsed)) {
          updateLiveStats(parsed);
          applyOrganismEvidence(parsed);
          markTelemetryFresh();
          return;
        }

        // HTTP reachability is healthy, but an empty or unrecognized payload
        // must not refresh the dashboard's telemetry evidence timestamp.
        markTelemetryUnavailable();
        return;
      }
    } catch (err) {
      console.warn(
        '[Telemetry] metrics fallback failed:',
        err instanceof Error ? err.message : err
      );
    }

    useStore.getState().setDataChannelStatus?.({
      ...useStore.getState().dataChannelStatus,
      restPolling: 'failed',
    });
    setIsUsingLiveBackendData(false);
    useStore.getState().setAuthorityEvidence?.({
      rest: 'failed',
      telemetry: 'stale',
    });
    setTelemetryError(true);
  }, [updateLiveStats, setIsUsingLiveBackendData, applyOrganismEvidence]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let timer: number | undefined;

    // Self-scheduling loop instead of a fixed interval: skip reads while the
    // tab is backgrounded (no redundant gateway load) and add jitter so many
    // open tabs do not synchronize into a burst. Returning to the tab triggers
    // an immediate refresh, so the operator never sees stale telemetry.
    const schedule = (delay: number) => {
      timer = window.setTimeout(async () => {
        if (document.visibilityState === 'visible') await syncLiveStats();
        schedule(5000 + Math.random() * 1500);
      }, delay);
    };

    syncLiveStats();
    schedule(5000);

    const onVisible = () => {
      if (document.visibilityState === 'visible') void syncLiveStats();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      if (timer) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [isAuthenticated, syncLiveStats]);

  // Establish organism-link evidence separately from generic dashboard telemetry.
  // Prefer CommandCenterSituation (gateway fan-out) then direct vitals.
  // Organism evidence changes operational posture, never ownership/command authority.
  useEffect(() => {
    if (!isAuthenticated) return;
    let disposed = false;
    const syncOrganismEvidence = async () => {
      try {
        // 1) Authoritative situation aggregate (includes organismVitals)
        try {
          const situation = await (typeof getCommandCenterSituation === 'function'
            ? getCommandCenterSituation()
            : apiClient.get('/command-center/situation'));
          if (disposed) return;
          const vitalsData = (situation as any)?.sources?.organismVitals?.data;
          if (vitalsData) {
            applyOrganismEvidence(vitalsData);
            const ok = (situation as any)?.sources?.organismVitals?.ok;
            if (ok === false) {
              useStore.getState().setAuthorityEvidence?.({ organism: 'unreachable' });
            }
            return;
          }
        } catch {
          // fall through to direct vitals
        }
        // 2) Direct vitals fallback
        const vitals = await apiClient.get('/organism/vitals');
        if (disposed) return;
        applyOrganismEvidence(vitals);
      } catch {
        if (!disposed) useStore.getState().setAuthorityEvidence?.({ organism: 'unreachable' });
      }
    };
    syncOrganismEvidence();
    const interval = setInterval(syncOrganismEvidence, 15000);
    return () => { disposed = true; clearInterval(interval); };
  }, [isAuthenticated, applyOrganismEvidence]);

  // ─── Domain bootstrap ───
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    const bootstrap = async () => {
      try {
        console.log('📦 Bootstrapping domain data...');
        // Canonical path is /workflow/status (singular).
        // /workflows is not on the KCPG allowlist and returns 403 in production.
        const [wf, guardianIssues, councilMembers, councilStats] = await Promise.all([
          apiClient
            .get<{ workflows?: any[]; items?: any[]; data?: any[] }>('/workflow/status')
            .catch(() => null),
          apiClient.get<{ issues: any[] }>('/guardian/issues').catch(() => null),
          apiClient.get<{ members: any[] }>('/council/members').catch(() => null),
          apiClient
            .get<{ activeProposal: any; active_proposal: any }>('/council/statistics')
            .catch(() => null),
        ]);
        if (cancelled) return;

        console.log('📦 Domain data loaded');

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
          <span
            role="status"
            aria-live="polite"
            className="font-mono text-xs text-slate-400 tracking-wider"
          >
            {bootStage === 'contacting'
              ? 'INITIALIZING CONTROL PLANE...'
              : bootStage === 'session'
                ? 'AWAITING AUTHORITATIVE SESSION...'
                : 'GATEWAY IS TAKING LONGER THAN EXPECTED...'}
          </span>
          {bootStage === 'slow' && (
            <button
              onClick={() => {
                setAuthError(null);
                setBootStage('contacting');
                setIsAuthLoading(true);
                setBootNonce((n) => n + 1);
              }}
              className="px-4 py-2 text-xs font-mono text-cyan-300 border border-cyan-500/30 rounded-lg hover:bg-cyan-500/10 cursor-pointer"
            >
              RETRY NOW
            </button>
          )}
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
          <p className="text-sm text-slate-400 mb-4">
            {typeof authError === 'string'
              ? authError
              : (authError as any)?.message ||
                (authError as any)?.error ||
                'Authentication error'}
          </p>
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
    return (
      <LoginPage
        onLoginSuccess={async () => {
          try {
            const session = await apiClient.get<{
              status: string;
              scopes?: string[];
              role?: any;
              workspaceId?: string;
              principalId?: string;
                }>('/auth/session');
            setCredentialSession({
              status: session.status as any,
              scopes: session.scopes || [],
              role: session.role,
              workspaceId: session.workspaceId,
              principalId: session.principalId,
            });
            setIsAuthenticated(session.status === 'active');
          } catch {
            setIsAuthenticated(false);
          }
        }}
      />
    );
  }

  const rawId = resolvePageId(currentPage);
  const pageId = isPageVisible(rawId) ? rawId : 'dashboard';
  const pageDef = PAGE_BY_ID[pageId] || PAGE_BY_ID.dashboard;
  const PageComponent = pageDef.component;

  const showHudDrawer = !focusMode && (telemetryHudOpen || telemetryError || density === 'wallboard');

  return (
    <MotionConfig reducedMotion="user">
    <div className={cn('kdo-app-shell min-h-screen md:h-dvh md:min-h-dvh md:max-h-dvh overflow-visible md:overflow-hidden text-slate-100 flex flex-col selection:bg-cyan-500/30 selection:text-cyan-100', focusMode && 'is-focus-mode', `is-density-${density}`)}>
      <SkipNavigation targetId="main-content" />
      <PWAController />
      <GlobalConfirmHost />
      <CommandBar />
      <ShortcutMatrixModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      {!focusMode && <Navbar />}
      {!focusMode && <SyncHealthStrip />}
      <AnimatePresence initial={false}>
        {showHudDrawer && (
          <motion.div
            key="kdo-hud-drawer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden shrink-0"
          >
            <SystemPulse />
            {/* Global floating diagnostics/payload launchers intentionally omitted: they obscured mobile page content. */}
            <AuthorityStateBar />
          </motion.div>
        )}
      </AnimatePresence>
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
        <div className="kdo-telemetry-alert">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>TELEMETRY LINK DEGRADED — retrying backend…</span>
        </div>
      )}

      <div
        className={
          'kdo-content-frame flex-1 flex flex-col md:flex-row w-full min-h-0 overflow-visible md:overflow-hidden ' +
          (focusMode ? 'kdo-focus-mode' : '') +
          ` kdo-density-${density}`
        }
      >
        <Sidebar />
        <div className="kdo-page-host flex-1 min-h-0 flex flex-col min-w-0 overflow-visible md:overflow-hidden">
          <ErrorBoundary fallbackTitle={`Failed to render ${pageDef.label}`}>
            <Suspense
              fallback={
                <div className="flex-1 flex items-center justify-center font-mono text-xs text-slate-500">
                  Loading {pageDef.label}…
                </div>
              }
            >
              <main
                id="main-content"
                className="kdo-page-scroll flex-1 min-h-0 w-full overflow-visible md:h-full md:max-h-full md:overflow-y-auto overflow-x-hidden md:overscroll-y-contain touch-pan-y"
                role="main"
                aria-label={`${pageDef.label} content`}
                tabIndex={-1}
              >
                <RouteTruthBar pageId={pageId} />
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={pageId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    className="w-full min-h-full kdo-page-stage"
                    data-page-level={pageDef.level}
                    data-page-tier={pageDef.tier}
                  >
                    <PageComponent />
                  </motion.div>
                </AnimatePresence>
              </main>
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
    </MotionConfig>
  );
}
