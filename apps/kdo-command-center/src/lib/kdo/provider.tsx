'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isKcpConfigured } from './endpoints';
import { isActiveGatewaySession, type GatewaySession } from './session';
import { loadSession } from './adapters/session';
import { loadDashboardLive, loadDeepHealth, loadSystemHealth } from './adapters/system';
import { loadCommandRegistry } from './adapters/commands';
import { loadCommandCenterReadModel } from './adapters/read-model';
import type {
  AdapterResult,
  AdapterStatus,
  CommandRegistrySummary,
  HealthDeep,
  LiveDashboard,
  ReadModelSummary,
  SystemHealth,
} from './contracts';

export interface KdoContextValue {
  phase: 'loading' | 'ready';
  connection: AdapterStatus;
  connectionReason?: string;
  session: GatewaySession | null;
  workspaceId?: string;
  systemHealth: AdapterResult<SystemHealth> | null;
  deepHealth: AdapterResult<HealthDeep> | null;
  dashboard: AdapterResult<LiveDashboard> | null;
  readModel: AdapterResult<ReadModelSummary> | null;
  commands: AdapterResult<CommandRegistrySummary> | null;
  lastRefresh: string | null;
  refresh: () => void;
}

const KdoContext = createContext<KdoContextValue | null>(null);

const IDLE_NOT_CONFIGURED = 'KCPG gateway endpoint is not configured.';

export function KdoProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<'loading' | 'ready'>('loading');
  const [connection, setConnection] = useState<AdapterStatus>('not_connected');
  const [connectionReason, setConnectionReason] = useState<string | undefined>(IDLE_NOT_CONFIGURED);
  const [session, setSession] = useState<GatewaySession | null>(null);
  const [systemHealth, setSystemHealth] = useState<AdapterResult<SystemHealth> | null>(null);
  const [deepHealth, setDeepHealth] = useState<AdapterResult<HealthDeep> | null>(null);
  const [dashboard, setDashboard] = useState<AdapterResult<LiveDashboard> | null>(null);
  const [readModel, setReadModel] = useState<AdapterResult<ReadModelSummary> | null>(null);
  const [commands, setCommands] = useState<AdapterResult<CommandRegistrySummary> | null>(null);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let disposed = false;

    async function run() {
      setPhase('loading');
      setConnectionReason(undefined);

      if (!isKcpConfigured()) {
        if (disposed) return;
        setSession(null);
        setConnection('not_connected');
        setConnectionReason(IDLE_NOT_CONFIGURED);
        setSystemHealth(null);
        setDeepHealth(null);
        setDashboard(null);
        setReadModel(null);
        setCommands(null);
        setPhase('ready');
        return;
      }

      const sessionResult = await loadSession();
      if (disposed) return;

      if (sessionResult.status !== 'connected') {
        setSession(null);
        setConnection(sessionResult.status === 'unauthorized' ? 'unauthorized' : sessionResult.status);
        setConnectionReason(sessionResult.reason);
        setSystemHealth(null);
        setDeepHealth(null);
        setDashboard(null);
        setReadModel(null);
        setCommands(null);
        setPhase('ready');
        return;
      }

      const activeSession = sessionResult.data;
      const workspaceId = activeSession.workspaceId;
      setSession(activeSession);
      setConnection('connected');
      setConnectionReason(undefined);

      const [system, deep, live, read, cmds] = await Promise.all([
        loadSystemHealth(workspaceId),
        loadDeepHealth(workspaceId),
        loadDashboardLive(workspaceId),
        loadCommandCenterReadModel(workspaceId),
        loadCommandRegistry(workspaceId),
      ]);
      if (disposed) return;

      setSystemHealth(system);
      setDeepHealth(deep);
      setDashboard(live);
      setReadModel(read);
      setCommands(cmds);
      setLastRefresh(new Date().toISOString());
      setPhase('ready');
    }

    void run().catch((err) => {
      if (disposed) return;
      setConnection('error');
      setConnectionReason(err instanceof Error ? err.message : 'KDO adapter failed.');
      setPhase('ready');
    });

    return () => {
      disposed = true;
      controller.abort();
    };
  }, [refreshKey]);

  const value = useMemo<KdoContextValue>(() => ({
    phase,
    connection,
    connectionReason,
    session,
    workspaceId: session?.workspaceId,
    systemHealth,
    deepHealth,
    dashboard,
    readModel,
    commands,
    lastRefresh,
    refresh,
  }), [phase, connection, connectionReason, session, systemHealth, deepHealth, dashboard, readModel, commands, lastRefresh, refresh]);

  return <KdoContext.Provider value={value}>{children}</KdoContext.Provider>;
}

export function useKdo(): KdoContextValue {
  const ctx = useContext(KdoContext);
  if (!ctx) throw new Error('useKdo must be used inside KdoProvider');
  return ctx;
}

export function useKdoSessionActive(): boolean {
  const { session } = useKdo();
  return isActiveGatewaySession(session);
}
