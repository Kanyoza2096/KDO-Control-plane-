import { useCallback, useEffect, useMemo, useState } from 'react';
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

type SourceState = 'live' | 'degraded' | 'unknown';
type Snapshot = {
  situation: any | null;
  readModel: any | null;
  health: any | null;
  commands: any[];
  workforce: any | null;
  bridge: any | null;
  connectors: any | null;
  diagnostics: any | null;
  sourceState: SourceState;
  truthConflict: TruthConflict | null;
  refreshedAt: string | null;
  provenance: TruthProvenance[];
};

const EMPTY: Snapshot = {
  situation: null,
  readModel: null,
  health: null,
  commands: [],
  workforce: null,
  bridge: null,
  connectors: null,
  diagnostics: null,
  sourceState: 'unknown',
  truthConflict: null,
  refreshedAt: null,
  provenance: [],
};

function asArray(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.commands)) return value.commands;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.connectors)) return value.connectors;
  return [];
}

function fulfilled(result: PromiseSettledResult<any>): any | null {
  return result.status === 'fulfilled' ? result.value : null;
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
  const raw = value?.observedAt ?? value?.observed_at ?? value?.observationTime ?? value?.observed_at_ms;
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
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.getCommandCenterSituation(),
      api.getCommandCenterReadModel(),
      api.getSystemHealth(),
      api.getControlCommands(),
      api.getWorkforceExecutionStatus(),
      api.getAutonomousWorkforceBridgeStatus(),
      api.getSystemConnectors(),
      api.getRuntimeDiagnostics(),
    ]);

    const [situation, readModel, health, commands, workforce, bridge, connectors, diagnostics] = results;
    const successfulSources = results.filter((result) => result.status === 'fulfilled').length;
    const next: Snapshot = {
      situation: fulfilled(situation),
      readModel: fulfilled(readModel),
      health: fulfilled(health),
      commands: asArray(fulfilled(commands)),
      workforce: fulfilled(workforce),
      bridge: fulfilled(bridge),
      connectors: fulfilled(connectors),
      diagnostics: fulfilled(diagnostics),
      sourceState: 'unknown',
      truthConflict: null,
      refreshedAt: new Date().toISOString(),
      provenance: [],
    };
    next.provenance = [
      ['situation', next.situation],
      ['readModel', next.readModel],
      ['health', next.health],
      ['diagnostics', next.diagnostics],
    ].map(([source, value]) => buildTruthProvenance(String(source), value));
    next.truthConflict = detectTruthConflict('system-state', [
      { source: 'situation', value: next.situation?.state, observedAt: observedAtOf(next.situation) },
      { source: 'readModel', value: next.readModel?.state, observedAt: observedAtOf(next.readModel) },
      { source: 'health', value: next.health?.status ?? next.health?.state, observedAt: observedAtOf(next.health) },
      { source: 'diagnostics', value: next.diagnostics?.summary?.state ?? next.diagnostics?.state, observedAt: observedAtOf(next.diagnostics) },
    ]);
    next.sourceState = successfulSources < results.length || next.truthConflict?.severity !== 'NONE' ? 'degraded' : sourceState(next);
    setSnapshot(next);

    if (successfulSources === 0) {
      setError('No authoritative Control Plane source was observed. KDO is not manufacturing a healthy state.');
    } else if (successfulSources < results.length) {
      setError(`${results.length - successfulSources} authoritative source(s) were unavailable. The situation remains partial/degraded until refreshed.`);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sourceSummary = useMemo(() => {
    const summary = snapshot.situation?.summary;
    return {
      successful: observedCount(summary?.successful),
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
    commands: snapshot.commands.length > 0,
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

  const capabilityCount = snapshot.commands.length || null;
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

  return (
    <PageContainer className="kdo-command-center-v2-page">
      <div className="kdo-cc-v2">
        <header className="kdo-cc-hero">
          <div className="kdo-cc-hero-copy">
            <div className="kdo-cc-eyebrow"><span className="kdo-cc-live-mark" /> KANYOZA CORE <span className="kdo-cc-slash">/</span> OPERATIONS</div>
            <div className="kdo-cc-title-row">
              <div>
                <h1>Command Center</h1>
                <p>One operational picture. Evidence-led decisions. Verified outcomes.</p>
              </div>
              <span className={cn('kdo-cc-state', snapshot.sourceState)}><span />{text(snapshot.sourceState)} SOURCE STATE</span>
            </div>
            <div className="kdo-cc-context">
              <span><Activity size={14} /> {snapshot.refreshedAt ? `Last observation ${new Date(snapshot.refreshedAt).toLocaleTimeString()}` : 'Waiting for first observation'}</span>
              <span><ShieldCheck size={14} /> Unknown is never treated as healthy</span>
            </div>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} className="kdo-cc-refresh">
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            {loading ? 'Refreshing…' : 'Refresh platform'}
          </button>
        </header>

        {error && <div className="kdo-cc-alert"><AlertTriangle size={18} /><div><strong>Evidence needs attention</strong><span>{error}</span></div></div>}
        {snapshot.truthConflict && snapshot.truthConflict.severity !== 'NONE' && <div className="kdo-cc-alert is-critical"><AlertTriangle size={18} /><div><strong>Conflicting platform evidence</strong><span>{snapshot.truthConflict.detail} Sources: {snapshot.truthConflict.conflictingSources.join(', ')}. Values: {snapshot.truthConflict.values.join(' vs ')}.</span></div></div>}

        <section className="kdo-cc-overview" aria-label="Operational summary">
          <article className="kdo-cc-overview-card is-state">
            <span className="kdo-cc-card-label">Platform posture</span>
            <strong>{text(systemState)}</strong>
            <span className="kdo-cc-card-foot">{sourceSummary.successful ?? '—'} of {sourceSummary.total ?? '—'} sources responding</span>
          </article>
          <button type="button" className="kdo-cc-overview-card" onClick={() => go('incident')}>
            <span className="kdo-cc-card-label">Critical incidents</span>
            <strong>{attention.incidents === null ? '—' : attention.incidents}</strong>
            <span className="kdo-cc-card-foot">Open incident workspace <ArrowRight size={13} /></span>
          </button>
          <button type="button" className="kdo-cc-overview-card" onClick={() => go('council')}>
            <span className="kdo-cc-card-label">Pending approvals</span>
            <strong>{attention.approvals === null ? '—' : attention.approvals}</strong>
            <span className="kdo-cc-card-foot">Review governed actions <ArrowRight size={13} /></span>
          </button>
          <button type="button" className="kdo-cc-overview-card" onClick={() => go('execution-operations')}>
            <span className="kdo-cc-card-label">Failed / uncertain</span>
            <strong>{attention.failed === null && attention.uncertain === null ? '—' : (attention.failed ?? 0) + (attention.uncertain ?? 0)}</strong>
            <span className="kdo-cc-card-foot">Inspect execution outcomes <ArrowRight size={13} /></span>
          </button>
        </section>

        <div className="kdo-cc-main-grid">
          <div className="kdo-cc-primary-column">
            <section className="kdo-cc-panel kdo-cc-posture">
              <div className="kdo-cc-panel-heading">
                <div><span className="kdo-cc-section-kicker">LIVE OPERATING PICTURE</span><h2>Platform posture</h2><p>Signals from the backend, not inferred success.</p></div>
                <span className={cn('kdo-cc-state-mini', snapshot.sourceState)}>{snapshot.sourceState === 'live' ? 'OBSERVED' : snapshot.sourceState.toUpperCase()}</span>
              </div>
              <div className="kdo-cc-signal-grid">
                <StateSignal label="Intelligence" value={snapshot.situation ? text(snapshot.situation.state) : 'UNKNOWN'} icon={<BrainCircuit />} />
                <StateSignal label="Workforce" value={workforceRuns === null ? 'UNKNOWN' : `${workforceRuns} ACTIVE RUNS`} icon={<Bot />} />
                <StateSignal label="Governance" value={governanceState === null ? 'UNKNOWN' : text(governanceState)} icon={<ShieldCheck />} />
                <StateSignal label="Execution" value={diagnosticsState === null ? 'UNKNOWN' : text(diagnosticsState)} icon={<Workflow />} />
                <StateSignal label="Connectors" value={connectorCount === null ? 'UNKNOWN' : `${connectorCount} OBSERVED`} icon={<GitBranch />} />
                <StateSignal label="Autonomy" value={bridgeState === null ? 'UNKNOWN' : text(bridgeState)} icon={<Network />} />
              </div>
              <div className="kdo-cc-source-footer">
                <span><span className="kdo-cc-source-dot" /> {sourceSummary.successful ?? 0} sources responding</span>
                <span>{sourceSummary.failed ?? 0} unavailable</span>
                <span>{sourceSummary.critical ?? 0} critical source failures</span>
              </div>
            </section>

            <section className="kdo-cc-panel">
              <div className="kdo-cc-panel-heading">
                <div><span className="kdo-cc-section-kicker">CONTROL LIFECYCLE</span><h2>From signal to verified outcome</h2><p>Each stage must have evidence before the next is trusted.</p></div>
                <Command size={20} />
              </div>
              <div className="kdo-cc-lifecycle">
                <FlowNode label="01 · SIGNAL" value={snapshot.situation ? 'OBSERVED' : 'UNKNOWN'} active={Boolean(snapshot.situation)} />
                <FlowLine />
                <FlowNode label="02 · DECISION" value={snapshot.readModel ? 'OBSERVED' : 'UNKNOWN'} active={Boolean(snapshot.readModel)} />
                <FlowLine />
                <FlowNode label="03 · GOVERNANCE" value={governanceState ? text(governanceState) : 'UNKNOWN'} active={Boolean(governanceState)} />
                <FlowLine />
                <FlowNode label="04 · ACTION" value={capabilityCount === null ? 'NOT ADVERTISED' : `${capabilityCount} COMMANDS`} active={capabilityCount !== null} />
              </div>
              <div className="kdo-cc-integrity-note"><ShieldCheck size={16} /><span>This lifecycle is an evidence projection. It does not claim that an action ran or that recovery succeeded.</span></div>
            </section>

            <section className="kdo-cc-panel">
              <div className="kdo-cc-panel-heading">
                <div><span className="kdo-cc-section-kicker">OPERATIONAL WORKSPACES</span><h2>Control domains</h2><p>Open the focused workspace for the operation you need to manage.</p></div>
              </div>
              <div className="kdo-cc-domain-grid">
                <DomainNode title="CAPABILITIES" description="Runtime inventory, lifecycle, tests and certification." metric={capabilityCount} icon={<Layers3 />} onClick={() => go('capabilities')} />
                <DomainNode title="WORKFORCE" description="Workers, runs, permissions, autonomy and evidence." metric={workforceRuns} icon={<Bot />} onClick={() => go('workforce')} />
                <DomainNode title="GOVERNANCE" description="Policy, risk, Council, approvals and authority." metric={governanceState} icon={<ShieldCheck />} onClick={() => go('governance-operations')} />
                <DomainNode title="EXECUTION & RECEIPTS" description="Intents, durable work, receipts, verification and reconciliation." metric={executionSection?.state ?? attention.failed} icon={<Workflow />} onClick={() => go('execution-evidence')} />
                <DomainNode title="INTELLIGENCE" description="Signals, decisions, evidence and confirmed learning." metric={snapshot.situation ? 1 : null} icon={<BrainCircuit />} onClick={() => go('intelligence-learning-operations')} />
                <DomainNode title="TEST & RECOVERY" description="Scenario tests, bounded recovery and failure evidence." metric={null} icon={<TestTube2 />} onClick={() => go('capability-test-lab')} />
              </div>
            </section>

            <section className="kdo-cc-panel">
              <div className="kdo-cc-panel-heading">
                <div><span className="kdo-cc-section-kicker">EVIDENCE & TRUST</span><h2>Source confidence</h2><p>Freshness, authority and conflicting evidence remain visible.</p></div>
                <span className={cn('kdo-cc-certification', truthCertification.status.toLowerCase())}>{truthCertification.status}</span>
              </div>
              <div className="kdo-cc-evidence-stats">
                <div><span>Required evidence</span><strong>{truthCertification.requiredEvidence}</strong></div>
                <div><span>Usable evidence</span><strong>{truthCertification.usableEvidence}</strong></div>
                <div><span>Stale evidence</span><strong>{truthCertification.staleEvidence}</strong></div>
                <div><span>Unknown evidence</span><strong>{truthCertification.unknownEvidence}</strong></div>
              </div>
              {truthCertification.reasons.length > 0 && <p className="kdo-cc-evidence-reasons">{truthCertification.reasons.join(' · ')}</p>}
              <details className="kdo-cc-evidence-details">
                <summary>Inspect evidence chain and source provenance</summary>
                {evidenceChain.length > 0 && <div className="kdo-cc-chain-grid">{evidenceChain.map((link) => <div key={link.id} className="kdo-cc-chain-item"><div><span>{link.kind}</span><b>{link.status}</b></div><strong>{link.source}</strong><p>{link.detail}</p>{link.observedAt && <small>Observed {link.observedAt}</small>}</div>)}</div>}
                {snapshot.provenance.length > 0 && <div className="kdo-cc-provenance-grid">{snapshot.provenance.map((item) => <div key={item.source}><strong>{item.source}</strong><span>{item.freshness} · {item.authority}</span><small>Observed: {item.observedAt ?? 'UNKNOWN'}</small><small>Fingerprint: {item.evidenceFingerprint ?? 'NOT PROVIDED'}</small></div>)}</div>}
              </details>
            </section>
          </div>

          <aside className="kdo-cc-rail">
            <section className="kdo-cc-panel kdo-cc-attention">
              <div className="kdo-cc-panel-heading">
                <div><span className="kdo-cc-section-kicker">OPERATOR PRIORITIES</span><h2>Needs attention</h2><p>Open queues backed by the current read model.</p></div>
                <AlertTriangle size={19} />
              </div>
              <AttentionItem label="Failed actions" value={attention.failed} page="execution-operations" go={go} danger />
              <AttentionItem label="Uncertain executions" value={attention.uncertain} page="execution-operations" go={go} />
              <AttentionItem label="Pending approvals" value={attention.approvals} page="council" go={go} />
              <AttentionItem label="Critical incidents" value={attention.incidents} page="incident" go={go} danger />
              <div className="kdo-cc-rail-foot">A dash means no authoritative count was observed — it does not mean zero.</div>
            </section>

            <section className="kdo-cc-panel kdo-cc-shortcuts">
              <div className="kdo-cc-panel-heading"><div><span className="kdo-cc-section-kicker">QUICK ACCESS</span><h2>Operator tools</h2></div></div>
              <QuickLink label="System Situation" detail="Canonical read model" onClick={() => go('system-situation')} />
              <QuickLink label="Execution Ledger" detail="Durable transaction evidence" onClick={() => go('execution-ledger')} />
              <QuickLink label="Receipt Propagation" detail="Intent → receipt → verification" onClick={() => go('execution-evidence')} />
              <QuickLink label="Reconciliation Desk" detail="Resolve uncertain external truth" onClick={() => go('reconciliation-desk')} />
              <QuickLink label="Connector Fabric" detail="Provider inventory and health" onClick={() => go('connector-fabric')} />
            </section>

            <section className="kdo-cc-panel kdo-cc-source-panel">
              <div className="kdo-cc-panel-heading"><div><span className="kdo-cc-section-kicker">OBSERVABILITY</span><h2>Source availability</h2></div></div>
              <div className="kdo-cc-source-list">{Object.entries(sourceAvailability).map(([name, available]) => <div key={name}><span className={available ? 'is-available' : 'is-unavailable'} /><span>{name.replace(/([A-Z])/g, ' $1')}</span><strong>{available ? ((sourceFreshness as any)[name] ?? 'OBSERVED').toUpperCase() : 'UNAVAILABLE'}</strong></div>)}</div>
              <p className="kdo-cc-rail-foot">Projection only · backend authority remains the source of truth.</p>
            </section>
          </aside>
        </div>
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
