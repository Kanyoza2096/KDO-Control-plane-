import { useEffect, useMemo, useState } from 'react';
import { MessageSquareText, ShieldCheck, TriangleAlert, WifiOff } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { sanitizeFailureMessage } from '../../lib/apiFailure';
import { AIBrainHeader } from './AIBrainHeader';
import { BrainOverview } from './BrainOverview';
import { CognitionPipeline } from './CognitionPipeline';
import { MindActivityExplorer } from './MindActivityExplorer';
import { AIProfileInventory } from './AIProfileInventory';
import { CapabilityTelemetryStatus } from './CapabilityTelemetryStatus';
import { IntelligenceReadModel } from './IntelligenceReadModel';
import {
  isoFromMs,
  projectAIConfig,
  projectCapabilities,
  projectControlPlane,
  projectHealth,
  projectMind,
  projectProfiles,
  resolveSourceState,
  type BrainSource,
  type MindCategory,
} from './brainProjection';
import './ai-brain.css';

function AIBrainConversationContext() {
  const handoff = useStore((state) => state.aiBrainConversationHandoff);
  const clearHandoff = useStore((state) => state.setAIBrainConversationHandoff);
  const [instruction, setInstruction] = useState('');
  useEffect(() => {
    if (!handoff?.instruction) return;
    setInstruction(handoff.instruction);
    clearHandoff(null);
  }, [handoff, clearHandoff]);
  if (!instruction) return null;
  return (
    <Card variant="glass" className="mb-4 space-y-3 border border-cyan-500/20 p-4">
      <div className="flex items-center gap-2 font-semibold text-cyan-200">
        <MessageSquareText className="h-4 w-4" /> AI Chat investigation brief
      </div>
      <p className="text-xs text-slate-400">
        Read-only context. Assistant discussion is advisory, not authoritative telemetry or verified evidence. Compare
        the brief with the workspace evidence shown below. No model, profile or runtime settings are changed.
      </p>
      <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950/70 p-3 font-sans text-xs text-slate-300">
        {instruction}
      </pre>
      <Button onClick={() => setInstruction('')} variant="outline" size="sm">Dismiss context</Button>
    </Card>
  );
}

export function AIBrainPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const [mindCategory, setMindCategory] = useState<MindCategory | 'all'>('all');

  const canQueryWorkspace = Boolean(isAuthenticated && workspaceId);

  const mindQuery = useBackendQuery(['getOrganismMind'], () => api.getOrganismMind(), {
    enabled: canQueryWorkspace,
    refetchInterval: 15_000,
  });
  const profilesQuery = useBackendQuery(['ai-profiles', 'live'], () => api.getAIProfiles(), {
    enabled: canQueryWorkspace,
    refetchInterval: 20_000,
  });
  const configQuery = useBackendQuery(['getAIConfig'], () => api.getAIConfig(), {
    refetchInterval: 30_000,
  });
  const controlPlaneQuery = useBackendQuery(['ai-control-plane', 'snapshot'], () => api.getAIControlPlaneSnapshot(), {
    enabled: canQueryWorkspace,
    refetchInterval: 30_000,
  });
  const capabilitiesQuery = useBackendQuery(['getCapabilities'], () => api.getCapabilities(), {
    refetchInterval: 60_000,
  });
  const healthQuery = useBackendQuery(['system-health'], () => api.getSystemHealth(), {
    refetchInterval: 20_000,
  });

  const mind = useMemo(() => projectMind(mindQuery.data), [mindQuery.data]);
  useEffect(() => {
    if (mindCategory === 'all') return;
    if (!mind.channels.some((channel) => channel.category === mindCategory)) setMindCategory('all');
  }, [mind.channels, mindCategory]);
  const profiles = useMemo(() => projectProfiles(profilesQuery.data), [profilesQuery.data]);
  const config = useMemo(() => projectAIConfig(configQuery.data), [configQuery.data]);
  const controlPlane = useMemo(() => projectControlPlane(controlPlaneQuery.data), [controlPlaneQuery.data]);
  const capabilities = useMemo(() => projectCapabilities(capabilitiesQuery.data), [capabilitiesQuery.data]);
  const health = useMemo(() => projectHealth(healthQuery.data), [healthQuery.data]);

  const mindState = resolveSourceState({
    isError: mindQuery.isError,
    isLoading: mindQuery.isLoading,
    hasData: mindQuery.data != null,
    payloadState: mind.provenance,
  });
  const profilesState = resolveSourceState({
    isError: profilesQuery.isError,
    isLoading: profilesQuery.isLoading,
    hasData: profilesQuery.data != null,
    payloadState: profiles.provenance,
  });
  const configState = resolveSourceState({
    isError: configQuery.isError,
    isLoading: configQuery.isLoading,
    hasData: configQuery.data != null,
    payloadState: config.provenance,
  });
  const controlPlaneState = resolveSourceState({
    isError: controlPlaneQuery.isError,
    isLoading: controlPlaneQuery.isLoading,
    hasData: controlPlaneQuery.data != null,
    payloadState: controlPlane.provenance,
  });
  const capabilityState = resolveSourceState({
    isError: capabilitiesQuery.isError,
    isLoading: capabilitiesQuery.isLoading,
    hasData: capabilitiesQuery.data != null,
    payloadState: capabilities.provenance,
  });
  const healthState = resolveSourceState({
    isError: healthQuery.isError,
    isLoading: healthQuery.isLoading,
    hasData: healthQuery.data != null,
    payloadState: health.provenance,
  });

  const sources = useMemo<BrainSource[]>(() => [
    {
      id: 'mind',
      label: 'Workspace mind events',
      route: 'GET /organism/mind',
      scope: 'workspace',
      state: mindState,
      detail: mind.summary,
      rows: mind.total,
      payloadObservedAt: mind.observedAt,
      readAt: isoFromMs(mindQuery.dataUpdatedAt),
    },
    {
      id: 'profiles',
      label: 'Workspace AI profiles',
      route: 'GET /workspaces/{workspace_id}/ai-profiles',
      scope: 'workspace',
      state: profilesState,
      detail: profiles.summary,
      rows: profiles.observed ? profiles.rows.length : null,
      payloadObservedAt: profiles.observedAt,
      readAt: isoFromMs(profilesQuery.dataUpdatedAt),
    },
    {
      id: 'config',
      label: 'AI routing configuration',
      route: 'GET /ai/config',
      scope: 'gateway',
      state: configState,
      detail: config.summary,
      rows: config.observed ? config.fields.length : null,
      payloadObservedAt: config.observedAt,
      readAt: isoFromMs(configQuery.dataUpdatedAt),
    },
    {
      id: 'control-plane',
      label: 'AI resource projection',
      route: 'GET /ai-control-plane/snapshot',
      scope: 'workspace',
      state: controlPlaneState,
      detail: controlPlane.summary,
      rows: controlPlane.resourceCount,
      payloadObservedAt: controlPlane.observedAt,
      readAt: isoFromMs(controlPlaneQuery.dataUpdatedAt),
    },
    {
      id: 'capabilities',
      label: 'Sector-pack capability portfolio',
      route: 'GET /sector-packs',
      scope: 'gateway',
      state: capabilityState,
      detail: capabilities.summary,
      rows: capabilities.observed ? capabilities.rows.length : null,
      payloadObservedAt: capabilities.observedAt,
      readAt: isoFromMs(capabilitiesQuery.dataUpdatedAt),
    },
    {
      id: 'health',
      label: 'Gateway health',
      route: 'GET /system/health',
      scope: 'gateway',
      state: healthState,
      detail: health.summary,
      rows: health.serviceCount,
      payloadObservedAt: health.observedAt,
      readAt: isoFromMs(healthQuery.dataUpdatedAt),
    },
  ], [
    mind,
    mindState,
    mindQuery.dataUpdatedAt,
    profiles,
    profilesState,
    profilesQuery.dataUpdatedAt,
    config,
    configState,
    configQuery.dataUpdatedAt,
    controlPlane,
    controlPlaneState,
    controlPlaneQuery.dataUpdatedAt,
    capabilities,
    capabilityState,
    capabilitiesQuery.dataUpdatedAt,
    health,
    healthState,
    healthQuery.dataUpdatedAt,
  ]);

  const sourcesBound = sources.filter((source) => !['UNAVAILABLE', 'LOADING', 'UNKNOWN'].includes(source.state)).length;
  const sourcesTotal = sources.length;
  const partial = sourcesBound < sourcesTotal
    || sources.some((source) => ['PARTIAL', 'STALE', 'UNAVAILABLE'].includes(source.state));
  const unavailableSources = sources.filter((source) => source.state === 'UNAVAILABLE').map((source) => source.label);
  const staleSources = sources.filter((source) => source.state === 'STALE').map((source) => source.label);
  const partialSources = sources.filter((source) => source.state === 'PARTIAL').map((source) => source.label);
  const unknownSources = sources.filter((source) => source.state === 'UNKNOWN').map((source) => source.label);
  const degraded = unavailableSources.length + staleSources.length + partialSources.length + unknownSources.length > 0;

  const lastCompletedRead = useMemo(() => {
    const times = [
      mindQuery.dataUpdatedAt,
      profilesQuery.dataUpdatedAt,
      configQuery.dataUpdatedAt,
      controlPlaneQuery.dataUpdatedAt,
      capabilitiesQuery.dataUpdatedAt,
      healthQuery.dataUpdatedAt,
    ].filter((value) => Number.isFinite(value) && value > 0);
    return times.length ? isoFromMs(Math.max(...times)) : null;
  }, [
    mindQuery.dataUpdatedAt,
    profilesQuery.dataUpdatedAt,
    configQuery.dataUpdatedAt,
    controlPlaneQuery.dataUpdatedAt,
    capabilitiesQuery.dataUpdatedAt,
    healthQuery.dataUpdatedAt,
  ]);

  const isRefreshing = [
    mindQuery,
    profilesQuery,
    configQuery,
    controlPlaneQuery,
    capabilitiesQuery,
    healthQuery,
  ].some((query) => query.isFetching);

  const refreshAll = () => {
    void Promise.allSettled([
      mindQuery.refetch(),
      profilesQuery.refetch(),
      configQuery.refetch(),
      controlPlaneQuery.refetch(),
      capabilitiesQuery.refetch(),
      healthQuery.refetch(),
    ]);
  };

  const selectCategory = (category: MindCategory) => {
    setMindCategory(category);
    if (typeof document === 'undefined') return;
    const target = document.getElementById('aib-mind-explorer');
    if (!target) return;
    const reduceMotion = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const mindError = mindQuery.error ? sanitizeFailureMessage(mindQuery.error.message) : null;
  const profilesError = profilesQuery.error ? sanitizeFailureMessage(profilesQuery.error.message) : null;
  const controlPlaneError = controlPlaneQuery.error ? sanitizeFailureMessage(controlPlaneQuery.error.message) : null;
  const firstError = mindError ?? profilesError ?? controlPlaneError;

  return (
    <PageContainer className="elite-ai-brain-page aib-shell min-w-0 w-full overflow-x-hidden">
      <AIBrainConversationContext />

      <AIBrainHeader
        workspaceId={workspaceId || null}
        sourcesBound={sourcesBound}
        sourcesTotal={sourcesTotal}
        lastReadAt={lastCompletedRead}
        isRefreshing={isRefreshing}
        onRefresh={refreshAll}
        partial={partial}
      />

      {!workspaceId && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-[11px] leading-5 text-amber-200">
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Workspace context is not bound. Workspace-scoped reads are disabled and no cross-workspace data is displayed.
        </div>
      )}

      {workspaceId && degraded && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-[11px] leading-5 text-amber-200">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Partial evidence read.
            {unavailableSources.length > 0 && ` Unavailable: ${unavailableSources.join(', ')}.`}
            {staleSources.length > 0 && ` Stale: ${staleSources.join(', ')}.`}
            {partialSources.length > 0 && ` Partial: ${partialSources.join(', ')}.`}
            {unknownSources.length > 0 && ` Unknown: ${unknownSources.join(', ')}.`}
            {' '}Last completed read: {lastCompletedRead ? new Date(lastCompletedRead).toLocaleString() : 'not supplied'}.
            {firstError && <span className="block mt-1 font-mono text-[10px] text-amber-200/70">{firstError}</span>}
          </span>
        </div>
      )}

      <IntelligenceReadModel workspaceId={workspaceId || null} enabled={canQueryWorkspace} />

      <BrainOverview
        mind={mind}
        profiles={profiles}
        controlPlane={controlPlane}
        mindState={mindState}
        profilesState={profilesState}
        controlPlaneState={controlPlaneState}
        sourcesBound={sourcesBound}
        sourcesTotal={sourcesTotal}
      />

      <CognitionPipeline
        mind={mind}
        mindState={mindState}
        controlPlane={controlPlane}
        controlPlaneState={controlPlaneState}
        onSelectCategory={selectCategory}
        onOpenPage={setCurrentPage}
      />

      <MindActivityExplorer
        mind={mind}
        mindState={mindState}
        isFetching={mindQuery.isFetching}
        error={mindError}
        onRefresh={() => void mindQuery.refetch()}
        onOpenPage={setCurrentPage}
        category={mindCategory}
        onCategoryChange={setMindCategory}
      />

      <AIProfileInventory
        profiles={profiles}
        config={config}
        profilesState={profilesState}
        configState={configState}
        isFetching={profilesQuery.isFetching || configQuery.isFetching}
        error={profilesError}
        onRefresh={() => void Promise.allSettled([profilesQuery.refetch(), configQuery.refetch()])}
        onOpenPage={setCurrentPage}
      />

      <CapabilityTelemetryStatus
        capabilities={capabilities}
        health={health}
        controlPlane={controlPlane}
        sources={sources}
        capabilityState={capabilityState}
        healthState={healthState}
        controlPlaneState={controlPlaneState}
        isFetching={capabilitiesQuery.isFetching || healthQuery.isFetching}
        onRefresh={() => void Promise.allSettled([capabilitiesQuery.refetch(), healthQuery.refetch()])}
        onOpenPage={setCurrentPage}
      />

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/[.06] bg-white/[.02] p-3 font-mono text-[9px] uppercase tracking-[.08em] text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3 w-3 text-emerald-300" aria-hidden="true" /> Read-only projection
        </span>
        <span>No AI mutations</span>
        <span>No synthetic topology, activity, performance, training, memory or learning metrics</span>
        <span>Workspace-scoped reads only</span>
      </footer>
    </PageContainer>
  );
}
