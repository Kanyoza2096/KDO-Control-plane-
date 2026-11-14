import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  BrainCircuit,
  CheckCircle2,
  Command,
  GitBranch,
  Layers3,
  Network,
  RefreshCw,
  ShieldCheck,
  TestTube2,
  Workflow,
  XCircle,
  CircleDashed,
} from 'lucide-react';
import { displayValue } from '../../utils/displayValue';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { classifyEvidenceFreshness } from '../../lib/frontendTruth';
import { detectTruthConflict, type TruthConflict } from '../../lib/truthConflict';
import { buildTruthProvenance, type TruthProvenance } from '../../lib/truthProvenance';
import { buildEvidenceChain } from '../../lib/evidenceChain';
import { certifyTruthProjection } from '../../lib/truthCertification';

type Scope = 'workspace' | 'species';
type SourceState = 'live' | 'degraded' | 'unknown';

type Snapshot = {
  situation: any | null;
  readModel: any | null;
  health: any | null;
  commands: any[];
  commandsAvailable: boolean;
  workforce: any | null;
  bridge: any | null;
  connectors: any | null;
  diagnostics: any | null;
  sourceState: SourceState;
  truthConflict: TruthConflict | null;
  refreshedAt: string | null;
  provenance: TruthProvenance[];
  scope: Scope;
  workspaceId: string | null;
};

const EMPTY: Snapshot = {
  situation: null,
  readModel: null,
  health: null,
  commands: [],
  commandsAvailable: false,
  workforce: null,
  bridge: null,
  connectors: null,
  diagnostics: null,
  sourceState: 'unknown',
  truthConflict: null,
  refreshedAt: null,
  provenance: [],
  scope: 'workspace',
  workspaceId: null,
};

function asArray(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.commands)) return value.commands;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.connectors)) return value.connectors;
  if (Array.isArray(value?.workspaces)) return value.workspaces;
  return [];
}

function text(value: unknown, fallback = 'UNKNOWN'): string {
  const normalized = displayValue(value, fallback).trim();
  return normalized ? normalized.replaceAll('_', ' ').toUpperCase() : fallback;
}

function stateTone(value: unknown): string {
  const state = String(value ?? '').toLowerCase();
  if (['healthy', 'live', 'operational', 'ok', 'running', 'certified'].includes(state)) {
    return 'text-emerald-300 border-emerald-400/20 bg-emerald-400/[0.06]';
  }
  if (['degraded', 'warning', 'stale', 'testing', 'pending'].includes(state)) {
    return 'text-amber-300 border-amber-400/20 bg-amber-400/[0.06]';
  }
  if (['critical', 'failed', 'unhealthy', 'offline'].includes(state)) {
    return 'text-rose-300 border-rose-400/20 bg-rose-400/[0.06]';
  }
  return 'text-slate-400 border-white/[0.08] bg-white/[0.02]';
}

function observedAtOf(value: any): number | null {
  const raw = value?.evidenceProvenance?.observedAt ?? value?.canonicalEvidence?.evidenceProvenance?.observedAt ?? value?.observedAt ?? value?.observed_at ?? value?.observationTime ?? value?.observed_at_ms;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && Number.isFinite(Date.parse(raw))) return Date.parse(raw);
  return null;
}

function normalizedSourceState(value: unknown): SourceState {
  const state = String(value ?? '').toUpperCase();
  if (['LIVE', 'HEALTHY', 'OK', 'OPERATIONAL', 'NOMINAL', 'RUNNING', 'ACTIVE'].includes(state)) return 'live';
  if (['DEGRADED', 'WARNING', 'STALE', 'PARTIAL'].includes(state)) return 'degraded';
  return 'unknown';
}

function sourceState(snapshot: Snapshot): SourceState {
  const situationState = normalizedSourceState(snapshot.situation?.state);
  const readModelState = normalizedSourceState(snapshot.readModel?.state);
  const healthState = normalizedSourceState(snapshot.health?.status ?? snapshot.health?.state);
  const diagnosticsState = normalizedSourceState(snapshot.diagnostics?.summary?.state ?? snapshot.diagnostics?.state);
  const states = [situationState, readModelState, healthState, diagnosticsState];
  const freshness = [
    ['situation', snapshot.situation],
    ['readModel', snapshot.readModel],
    ['health', snapshot.health],
    ['diagnostics', snapshot.diagnostics],
  ].map(([source, value]) => classifyEvidenceFreshness(observedAtOf(value), Date.now(), 60_000));
  if (freshness.includes('stale')) return 'degraded';
  if (states.includes('degraded')) return 'degraded';
  if (states.filter((state) => state === 'live').length >= 2) return 'live';
  return 'unknown';
}

function numberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function observedCount(...values: unknown[]): number | null {
  for (const value of values) {
    const n = numberOrNull(value);
    if (n !== null) return n;
  }
  return null;
}

export function SystemCommandCenterPage() {
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const scope = useStore((s) => s.commandCenterScope);
  const workspaceId = useStore((s) => s.workspaceId);
  const requestVersion = useRef(0);
  const snapshotRef = useRef<Snapshot>(EMPTY);
  const setScope = useStore((s) => s.setCommandCenterScope);
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPartialRead, setLastPartialRead] = useState<string | null>(null);
  const [platformRole, setPlatformRole] = useState<string | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    api.getSession()
      .then((session: any) => {
        if (!active) return;
        const role = session?.platformRole === 'super_admin' || session?.platformRole === 'operator'
          ? session.platformRole
          : null;
        setPlatformRole(role);
      })
      .catch(() => {
        if (active) setPlatformRole(null);
      })
      .finally(() => {
        if (active) setSessionLoaded(true);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (sessionLoaded && !platformRole && scope === 'species') {
      setScope('workspace');
    }
  }, [sessionLoaded, platformRole, scope, setScope]);

  const load = useCallback(async () => {
    const requestedScope = scope;
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    const previous = snapshotRef.current.scope === requestedScope
      && (requestedScope === 'species' || snapshotRef.current.workspaceId === requestedWorkspace)
      ? snapshotRef.current
      : { ...EMPTY, scope: requestedScope, workspaceId: requestedWorkspace };

    setLoading(true);
    setError(null);
    const valid = (value: any) => value != null && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string';
    const listValid = (value: any) => valid(value) && (Array.isArray(value) || Array.isArray(value.commands) || Array.isArray(value.items) || Array.isArray(value.data));

    if (requestedScope === 'species') {
      const results = await Promise.allSettled([
        api.getCommandCenterSituation('species'),
        api.getSystemHealth(),
      ]);
      if (version !== requestVersion.current || useStore.getState().commandCenterScope !== requestedScope || useStore.getState().workspaceId !== requestedWorkspace) return;

      const [situation, health] = results;
      const situationValid = situation.status === 'fulfilled' && valid(situation.value);
      const healthValid = health.status === 'fulfilled' && valid(health.value);
      const next: Snapshot = {
        ...previous,
        situation: situationValid ? situation.value : previous.situation,
        readModel: null,
        health: healthValid ? health.value : previous.health,
        commands: [],
        commandsAvailable: false,
        workforce: null,
        bridge: null,
        connectors: null,
        diagnostics: null,
        sourceState: 'unknown',
        truthConflict: null,
        refreshedAt: situationValid && healthValid ? new Date().toISOString() : previous.refreshedAt,
        provenance: [],
        scope: 'species',
        workspaceId: requestedWorkspace,
      };
      next.provenance = [
        ['situation', next.situation],
        ['health', next.health],
      ].map(([source, value]) => buildTruthProvenance(String(source), value));
      next.truthConflict = detectTruthConflict('system-state', [
        { source: 'situation', semanticKey: next.situation?.truthClaim?.key, value: next.situation?.truthClaim?.value, observedAt: observedAtOf(next.situation), authority: next.situation?.evidenceProvenance?.authority },
        { source: 'health', semanticKey: next.health?.truthClaim?.key, value: next.health?.truthClaim?.value, observedAt: observedAtOf(next.health), authority: next.health?.evidenceProvenance?.authority },
      ]);
      const successfulSources = Number(situationValid) + Number(healthValid);
      next.sourceState = successfulSources === 0 ? 'unknown' : successfulSources < results.length || next.truthConflict?.severity !== 'NONE' ? 'degraded' : sourceState(next);
      snapshotRef.current = next;
      setSnapshot(next);
      if (successfulSources === 0) setError('No authoritative platform source was observed. Last-known evidence is retained when available; otherwise state remains UNKNOWN.');
      else if (successfulSources < results.length) setError('One platform source is unavailable. The last-known snapshot is retained and marked degraded.');
      setLastPartialRead(successfulSources < results.length ? new Date().toISOString() : null);
      setLoading(false);
      return;
    }

    const results = await Promise.allSettled([
      api.getCommandCenterSituation('workspace'),
      api.getCommandCenterReadModel(),
      api.getSystemHealth(),
      api.getControlCommands(),
      api.getWorkforceExecutionStatus(),
      api.getAutonomousWorkforceBridgeStatus(),
      api.getSystemConnectors(),
      api.getRuntimeDiagnostics(),
    ]);
    if (version !== requestVersion.current || useStore.getState().commandCenterScope !== requestedScope || useStore.getState().workspaceId !== requestedWorkspace) return;

    const [situation, readModel, health, commands, workforce, bridge, connectors, diagnostics] = results;
    const commandsValid = commands.status === 'fulfilled' && listValid(commands.value);
    const validFlags = [
      situation.status === 'fulfilled' && valid(situation.value),
      readModel.status === 'fulfilled' && valid(readModel.value),
      health.status === 'fulfilled' && valid(health.value),
      commandsValid,
      workforce.status === 'fulfilled' && valid(workforce.value),
      bridge.status === 'fulfilled' && valid(bridge.value),
      connectors.status === 'fulfilled' && valid(connectors.value),
      diagnostics.status === 'fulfilled' && valid(diagnostics.value),
    ];
    const successfulSources = validFlags.filter(Boolean).length;
    const next: Snapshot = {
      ...previous,
      situation: validFlags[0] ? situation.status === 'fulfilled' ? situation.value : previous.situation : previous.situation,
      readModel: validFlags[1] ? readModel.status === 'fulfilled' ? readModel.value : previous.readModel : previous.readModel,
      health: validFlags[2] ? health.status === 'fulfilled' ? health.value : previous.health : previous.health,
      commands: commandsValid ? asArray(commands.status === 'fulfilled' ? commands.value : null) : previous.commands,
      commandsAvailable: commandsValid || previous.commandsAvailable,
      workforce: validFlags[4] ? workforce.status === 'fulfilled' ? workforce.value : previous.workforce : previous.workforce,
      bridge: validFlags[5] ? bridge.status === 'fulfilled' ? bridge.value : previous.bridge : previous.bridge,
      connectors: validFlags[6] ? connectors.status === 'fulfilled' ? connectors.value : previous.connectors : previous.connectors,
      diagnostics: validFlags[7] ? diagnostics.status === 'fulfilled' ? diagnostics.value : previous.diagnostics : previous.diagnostics,
      sourceState: 'unknown',
      truthConflict: null,
      refreshedAt: successfulSources === results.length ? new Date().toISOString() : previous.refreshedAt,
      provenance: [],
      scope: 'workspace',
      workspaceId: requestedWorkspace,
    };
    next.provenance = [
      ['situation', next.situation?.canonicalEvidence ?? next.situation],
      ['readModel', next.readModel],
      ['health', next.health],
      ['diagnostics', next.diagnostics],
    ].map(([source, value]) => buildTruthProvenance(String(source), value));
    next.truthConflict = detectTruthConflict('system-state', [
      { source: 'situation', semanticKey: next.situation?.truthClaim?.key, value: next.situation?.truthClaim?.value, observedAt: observedAtOf(next.situation), authority: next.situation?.evidenceProvenance?.authority },
      { source: 'readModel', semanticKey: next.readModel?.truthClaim?.key, value: next.readModel?.truthClaim?.value, observedAt: observedAtOf(next.readModel), authority: next.readModel?.evidenceProvenance?.authority },
      { source: 'health', semanticKey: next.health?.truthClaim?.key, value: next.health?.truthClaim?.value, observedAt: observedAtOf(next.health), authority: next.health?.evidenceProvenance?.authority },
      { source: 'diagnostics', semanticKey: next.diagnostics?.truthClaim?.key, value: next.diagnostics?.truthClaim?.value, observedAt: observedAtOf(next.diagnostics), authority: next.diagnostics?.evidenceProvenance?.authority },
    ]);
    next.sourceState = successfulSources === 0 ? 'unknown' : successfulSources < results.length || next.truthConflict?.severity !== 'NONE' ? 'degraded' : sourceState(next);
    snapshotRef.current = next;
    setSnapshot(next);
    if (successfulSources === 0) setError('No authoritative Control Plane source was observed. Last-known evidence is retained when available; otherwise state remains UNKNOWN.');
    else if (successfulSources < results.length) setError((results.length - successfulSources) + ' authoritative source(s) unavailable. Last-known evidence is retained and the snapshot remains degraded.');
    setLastPartialRead(successfulSources < results.length ? new Date().toISOString() : null);
    setLoading(false);
  }, [scope, workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    const empty = { ...EMPTY, scope, workspaceId };
    snapshotRef.current = empty;
    setSnapshot(empty);
    setError(null);
    setLastPartialRead(null);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load, scope, workspaceId]);

  const sourceSummary = useMemo(() => {
    const summary = snapshot.situation?.summary;
    return {
      successful: observedCount(summary?.successful, summary?.healthy),
      failed: observedCount(summary?.failed),
      critical: Array.isArray(summary?.criticalFailures) ? summary.criticalFailures.length : null,
      total: observedCount(summary?.sourceCount),
    };
  }, [snapshot.situation]);

  const sourceFreshness = useMemo(() => ({
    situation: classifyEvidenceFreshness(observedAtOf(snapshot.situation)),
    readModel: classifyEvidenceFreshness(observedAtOf(snapshot.readModel)),
    health: classifyEvidenceFreshness(observedAtOf(snapshot.health)),
    diagnostics: classifyEvidenceFreshness(observedAtOf(snapshot.diagnostics)),
  }), [snapshot]);

  const evidenceChain = useMemo(() => buildEvidenceChain(snapshot.provenance, snapshot.truthConflict, snapshot.sourceState.toUpperCase()), [snapshot.provenance, snapshot.truthConflict, snapshot.sourceState]);
  const truthCertification = useMemo(() => certifyTruthProjection(snapshot.provenance, snapshot.truthConflict ? [snapshot.truthConflict] : []), [snapshot.provenance, snapshot.truthConflict]);

  const sourceAvailability = useMemo(() => ({
    situation: snapshot.situation !== null,
    readModel: snapshot.readModel !== null,
    health: snapshot.health !== null,
    commands: snapshot.commandsAvailable,
    workforce: snapshot.workforce !== null,
    bridge: snapshot.bridge !== null,
    connectors: snapshot.connectors !== null,
    diagnostics: snapshot.diagnostics !== null,
  }), [snapshot]);

  const attention = useMemo(() => ({
    failed: observedCount(snapshot.readModel?.failed_actions, snapshot.readModel?.failedActions),
    uncertain: observedCount(snapshot.readModel?.uncertain_actions, snapshot.readModel?.uncertainActions),
    approvals: observedCount(snapshot.readModel?.pending_approvals, snapshot.readModel?.pendingApprovals),
    incidents: observedCount(snapshot.readModel?.critical_incidents, snapshot.readModel?.criticalIncidents),
  }), [snapshot.readModel]);

  const capabilityCount = snapshot.commandsAvailable ? snapshot.commands.length : null;
  const workforceRuns = observedCount(snapshot.workforce?.active_runs, snapshot.workforce?.activeRuns, snapshot.workforce?.running);
  const connectors = asArray(snapshot.connectors);
  const connectorCount = connectors.length || null;
  const go = (page: string) => setCurrentPage(page);

  const systemState = snapshot.readModel?.state ?? snapshot.situation?.state ?? snapshot.health?.status ?? null;
  const governanceSection = snapshot.readModel?.sections?.governance;
  const governanceState = governanceSection?.state ?? snapshot.readModel?.governance_state ?? snapshot.readModel?.governanceState ?? null;
  const executionSection = snapshot.readModel?.sections?.operations;
  const bridgeState = snapshot.bridge?.status ?? snapshot.readModel?.autonomy_state ?? snapshot.readModel?.autonomyState ?? null;
  const diagnosticsState = snapshot.diagnostics?.state ?? snapshot.diagnostics?.status ?? null;

  // Species-specific derived data
  const speciesSections = snapshot.scope === 'species' ? snapshot.situation?.sections ?? {} : {};
  const workspacesList = asArray(speciesSections?.workspaces?.data?.allWorkspaces?.workspaces);
  const workspaceCount = speciesSections?.workspaces?.data?.allWorkspaces?.count ?? workspacesList.length;

  return (
    <PageContainer>
      <div className="kdo-control-shell">
        <header className="kdo-command-header">
          <div>
            <div className="kdo-kicker"><span className="kdo-mark" /> KDO // SYSTEM COMMAND CENTER</div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="kdo-command-title">
                {scope === 'species' ? 'Platform-wide operational control' : 'System intelligence & operational control'}
              </h1>
              <span className={cn('kdo-state-pill', stateTone(snapshot.sourceState))}>
                <span className="kdo-state-dot" /> {text(snapshot.sourceState)} BACKEND
              </span>
            </div>
            <p className="kdo-command-subtitle">
              {scope === 'species'
                ? 'Platform operator view. All workspaces, global health, migrations, and SLO.'
                : 'Internal owner/operator surface. Evidence comes from the real Control Plane; absence remains visible.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-white/[0.02] p-1">
              <button
                type="button"
                onClick={() => setScope('workspace')}
                className={cn(
                  'rounded-md px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.12em] transition',
                  scope === 'workspace'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-500 hover:text-slate-300'
                )}
              >
                This Workspace
              </button>
              {sessionLoaded && platformRole && (
                <button
                  type="button"
                  onClick={() => setScope('species')}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.12em] transition',
                    scope === 'species'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-500 hover:text-slate-300'
                  )}
                >
                  All Workspaces
                </button>
              )}
            </div>
            <button type="button" onClick={() => void load()} disabled={loading} className="kdo-refresh">
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              Refresh evidence
            </button>
          </div>
        </header>

        {error && <div className="kdo-evidence-warning"><AlertTriangle className="h-4 w-4 shrink-0" /><span>{error}{lastPartialRead && <span className="ml-2 text-[9px] text-amber-200/70">Latest partial read {new Date(lastPartialRead).toLocaleTimeString()}</span>}</span></div>}

        {/* Source availability tiles */}
        <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {Object.entries(sourceAvailability).map(([name, available]) => (
            <div key={name} className={cn('rounded-xl border px-3 py-2 text-[9px] font-mono uppercase tracking-[.12em]', available ? 'border-emerald-300/10 bg-emerald-300/[.025] text-emerald-200/70' : 'border-amber-300/10 bg-amber-300/[.025] text-amber-200/70')}>
              <div>{name}</div><div className="mt-1">{available ? ((sourceFreshness as any)[name] ?? 'OBSERVED').toUpperCase() : 'UNAVAILABLE'}</div>
            </div>
          ))}
        </section>

        {/* Species-only: workspaces list */}
        {scope === 'species' && (
          <section className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Workspaces on Platform
              </div>
              <div className="text-[9px] uppercase text-slate-600">
                {workspaceCount} observed
              </div>
            </div>
            {workspacesList.length === 0 ? (
              <div className="text-[10px] text-slate-500 italic">No workspaces observed.</div>
            ) : (
              <div className="grid gap-2 md:grid-cols-2">
                {workspacesList.map((ws: any) => (
                  <div key={ws.id} className="rounded-lg border border-white/[0.06] bg-black/10 p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-slate-200">{ws.name ?? ws.id}</span>
                      <span className={cn('rounded border px-1.5 py-0.5 text-[9px] uppercase', ws.status === 'active' ? 'text-emerald-300 border-emerald-400/20' : 'text-slate-400 border-white/10')}>
                        {ws.status ?? 'unknown'}
                      </span>
                    </div>
                    <div className="mt-1 truncate font-mono text-[9px] text-slate-500">{ws.id}</div>
                    {ws.created_at && <div className="text-[9px] text-slate-600">created: {new Date(ws.created_at).toLocaleDateString()}</div>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {snapshot.truthConflict && snapshot.truthConflict.severity !== 'NONE' && <div className="kdo-evidence-warning"><AlertTriangle className="h-4 w-4 shrink-0" /><span>TRUTH CONFLICT: {snapshot.truthConflict.detail} Sources: {snapshot.truthConflict.conflictingSources.join(', ')}. Values: {snapshot.truthConflict.values.join(' vs ')}.</span></div>}
        {evidenceChain.length > 0 && <section className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"><div className="mb-2 flex items-center justify-between"><div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Evidence chain</div><div className="text-[9px] uppercase text-slate-600">projection only</div></div><div className="grid gap-2 md:grid-cols-3">{evidenceChain.map((link) => <div key={link.id} className="rounded-lg border border-white/[0.06] bg-black/10 p-2"><div className="flex items-center justify-between gap-2"><span className="text-[9px] uppercase tracking-wide text-slate-500">{link.kind}</span><span className={cn('rounded border px-1.5 py-0.5 text-[9px] uppercase', link.status === 'VERIFIED' ? 'border-emerald-400/20 text-emerald-300' : link.status === 'CONFLICTED' ? 'border-rose-400/20 text-rose-300' : link.status === 'MISSING' ? 'border-amber-400/20 text-amber-300' : 'border-white/10 text-slate-400')}>{link.status}</span></div><div className="mt-1 truncate text-[10px] text-slate-300">{link.source}</div><div className="mt-1 text-[9px] text-slate-500">{link.detail}</div>{link.observedAt && <div className="text-[9px] text-slate-600">observed: {link.observedAt}</div>}</div>)}</div></section>}
        <section className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Truth certification</div><div className="mt-1 text-[9px] text-slate-600">Traceability status only — never platform certification or execution authority.</div></div><span className={cn('rounded border px-2 py-1 text-[9px] font-semibold uppercase', truthCertification.status === 'CERTIFIED' ? 'text-emerald-300 border-emerald-400/20' : truthCertification.status === 'CONFLICTED' ? 'text-red-300 border-red-400/20' : truthCertification.status === 'DEGRADED' ? 'text-amber-300 border-amber-400/20' : 'text-slate-400 border-white/10')}>{truthCertification.status}</span></div><div className="mt-2 grid grid-cols-2 gap-2 text-[9px] text-slate-500 sm:grid-cols-4"><span>required: {truthCertification.requiredEvidence}</span><span>usable: {truthCertification.usableEvidence}</span><span>stale: {truthCertification.staleEvidence}</span><span>unknown: {truthCertification.unknownEvidence}</span></div>{truthCertification.reasons.length > 0 && <div className="mt-2 text-[9px] leading-5 text-slate-600">{truthCertification.reasons.join(' · ')}</div>}</section>
        {snapshot.provenance.length > 0 && <section className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"><div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Truth provenance</div><div className="grid gap-2 md:grid-cols-4">{snapshot.provenance.map((item) => <div key={item.source} className="rounded-lg border border-white/[0.06] bg-black/10 p-2"><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-medium uppercase tracking-wide text-slate-300">{item.source}</span><span className={cn('rounded border px-1.5 py-0.5 text-[9px] uppercase', item.freshness === 'FRESH' ? 'text-emerald-300 border-emerald-400/20' : item.freshness === 'STALE' ? 'text-amber-300 border-amber-400/20' : 'text-slate-400 border-white/10')}>{item.freshness}</span></div><div className="mt-1 text-[9px] text-slate-500">authority: {item.authority}</div><div className="text-[9px] text-slate-500">observed: {item.observedAt ?? 'UNKNOWN'}</div><div className="truncate text-[9px] text-slate-600">evidence: {item.evidenceFingerprint ?? 'NOT_PROVIDED'}</div></div>)}</div></section>}

        <section className="kdo-state-panel">
          <div className="kdo-section-head">
            <div><span className="kdo-label">SYSTEM STATE</span><h2>{text(systemState)}</h2></div>
            <span className="kdo-source">{snapshot.refreshedAt ? `REFRESHED ${new Date(snapshot.refreshedAt).toLocaleTimeString()}` : 'NO REFRESH'}</span>
          </div>
          <div className="kdo-state-grid">
            <StateSignal label="Intelligence" value={snapshot.situation ? text(snapshot.situation?.state) : 'UNKNOWN'} icon={<BrainCircuit />} />
            <StateSignal label="Workforce" value={workforceRuns === null ? 'UNKNOWN' : `${workforceRuns} ACTIVE RUNS`} icon={<Bot />} />
            <StateSignal label="Governance" value={governanceState === null ? 'UNKNOWN' : text(governanceState)} icon={<ShieldCheck />} />
            <StateSignal label="Execution" value={diagnosticsState === null ? 'UNKNOWN' : text(diagnosticsState)} icon={<Workflow />} />
            <StateSignal label="Connectors" value={connectorCount === null ? 'UNKNOWN' : `${connectorCount} OBSERVED`} icon={<GitBranch />} />
            <StateSignal label="Autonomy" value={bridgeState === null ? 'UNKNOWN' : text(bridgeState)} icon={<Network />} />
          </div>
        </section>

        <section className="kdo-operating-grid">
          <div className="kdo-flow-panel">
            <div className="kdo-section-head">
              <div><span className="kdo-label">OPERATING FLOW</span><h2>Signal → Decision → Governance → Action</h2></div>
              <Activity className="h-5 w-5 text-cyan-300" />
            </div>
            <div className="kdo-flow">
              <FlowNode label="SIGNAL" value={snapshot.situation ? 'OBSERVED' : 'UNKNOWN'} active={Boolean(snapshot.situation)} />
              <FlowLine />
              <FlowNode label="DECISION" value={snapshot.readModel ? 'OBSERVED' : 'UNKNOWN'} active={Boolean(snapshot.readModel)} />
              <FlowLine />
              <FlowNode label="GOVERNANCE" value={governanceState ? text(governanceState) : 'UNKNOWN'} active={Boolean(governanceState)} />
              <FlowLine />
              <FlowNode label="ACTION" value={capabilityCount === null ? 'UNKNOWN' : `${capabilityCount} COMMANDS`} active={capabilityCount !== null} />
            </div>
            <div className="kdo-flow-note"><CircleDashed className="h-3.5 w-3.5" /> The flow shows evidence availability, not inferred execution success.</div>
          </div>

          <div className="kdo-attention-panel">
            <div className="kdo-section-head"><div><span className="kdo-label">ATTENTION</span><h2>Operator queue</h2></div><AlertTriangle className="h-5 w-5 text-amber-300" /></div>
            <AttentionItem label="Failed actions" value={attention.failed} page="execution-operations" go={go} danger />
            <AttentionItem label="Uncertain executions" value={attention.uncertain} page="execution-operations" go={go} />
            <AttentionItem label="Pending approvals" value={attention.approvals} page="council" go={go} />
            <AttentionItem label="Critical incidents" value={attention.incidents} page="incident" go={go} danger />
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-3"><QuickLink label="System Situation" detail="Canonical read model" onClick={() => go('system-situation')} /><QuickLink label="Receipt Propagation" detail="Intent → receipt → verification" onClick={() => go('execution-evidence')} /><QuickLink label="Execution Ledger" detail="Durable transaction evidence" onClick={() => go('execution-ledger')} /><QuickLink label="Reconciliation Desk" detail="Uncertain external truth" onClick={() => go('reconciliation-desk')} /><QuickLink label="Connector Fabric" detail="Provider inventory & health" onClick={() => go('connector-fabric')} /></section>

        <section className="kdo-domain-grid">
          <DomainNode title="CAPABILITIES" description="Runtime inventory, lifecycle, tests and certification." metric={capabilityCount} icon={<Layers3 />} onClick={() => go('capabilities')} />
          <DomainNode title="WORKFORCE" description="Workers, runs, permissions, autonomy and evidence." metric={workforceRuns} icon={<Bot />} onClick={() => go('workforce')} />
          <DomainNode title="GOVERNANCE" description="Policy, risk, Council, approvals and authority." metric={governanceState} icon={<ShieldCheck />} onClick={() => go('governance-operations')} />
          <DomainNode title="EXECUTION" description="ActionIntent, durable work, receipts, verification and reconciliation." metric={executionSection?.state ?? attention.failed} icon={<Workflow />} onClick={() => go('execution-evidence')} />
          <DomainNode title="INTELLIGENCE" description="Signals, decisions, evidence and learning." metric={snapshot.situation ? 1 : null} icon={<BrainCircuit />} onClick={() => go('intelligence-learning-operations')} />
          <DomainNode title="TEST / RECOVERY" description="Real scenarios, failure injection and recovery evidence." metric={null} icon={<TestTube2 />} onClick={() => go('capability-test-lab')} />
        </section>

        <section className="kdo-evidence-strip">
          <EvidenceMetric label="Sources" value={sourceSummary.total} />
          <EvidenceMetric label="Healthy sources" value={sourceSummary.successful} />
          <EvidenceMetric label="Failed sources" value={sourceSummary.failed} />
          <EvidenceMetric label="Critical source failures" value={sourceSummary.critical} />
          <div className="kdo-evidence-rule" />
          <div className="kdo-truth-note"><CheckCircle2 className="h-4 w-4 text-cyan-300" /><span>Real backend evidence only. Unknown is a valid operational state.</span></div>
        </section>
      </div>
    </PageContainer>
  );
}

function QuickLink({ label, detail, onClick }: { label: string; detail: string; onClick: () => void }) { return <button type="button" onClick={onClick} className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4 text-left transition hover:border-cyan-300/20 hover:bg-cyan-300/[.025]"><div className="text-[10px] font-mono uppercase tracking-[.16em] text-cyan-300">{label}</div><div className="mt-1 text-xs text-slate-500">{detail}</div></button>; }

function StateSignal({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return <div className="kdo-state-signal"><div className="kdo-state-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>;
}

function FlowNode({ label, value, active }: { label: string; value: string; active: boolean }) {
  return <div className={cn('kdo-flow-node', active && 'kdo-flow-node-active')}><span className="kdo-flow-dot" /><span className="kdo-label">{label}</span><strong>{value}</strong></div>;
}

function FlowLine() { return <div className="kdo-flow-line" aria-hidden="true"><ArrowRight className="h-4 w-4" /></div>; }

function AttentionItem({ label, value, page, go, danger = false }: { label: string; value: number | null; page: string; go: (page: string) => void; danger?: boolean }) {
  return <button type="button" onClick={() => go(page)} className="kdo-attention-item"><span><span className={cn('kdo-attention-dot', danger ? 'bg-rose-400' : 'bg-amber-300')} />{label}</span><strong className={value === null ? 'text-slate-600' : 'text-slate-100'}>{value === null ? '—' : value}</strong></button>;
}

function DomainNode({ title, description, metric, icon, onClick }: { title: string; description: string; metric: number | string | null; icon: React.ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="kdo-domain-node"><div className="flex items-start justify-between gap-3"><div className="kdo-domain-icon">{icon}</div><ArrowRight className="h-4 w-4 text-slate-700 transition group-hover:text-cyan-300" /></div><div className="mt-4 text-sm font-semibold tracking-wide text-white">{title}</div><p>{description}</p><div className="kdo-domain-metric">{metric === null ? 'EVIDENCE PENDING' : typeof metric === 'number' ? `${metric.toLocaleString()} OBSERVED` : text(metric)}</div></button>;
}

function EvidenceMetric({ label, value }: { label: string; value: number | null }) {
  return <div className="kdo-evidence-metric"><span>{label}</span><strong>{value === null ? '—' : value.toLocaleString()}</strong></div>;
}
