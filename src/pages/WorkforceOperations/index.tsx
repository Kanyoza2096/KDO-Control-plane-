import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, Bot, CheckCircle2, CircleAlert, Clock, Gauge, GitBranch, Layers, LockKeyhole, RefreshCw, ShieldCheck, Users, Workflow } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { displayValue } from '../../utils/displayValue';
import { api } from '../../lib/apiClient';
import { buildWorkforceOperationsSnapshot, type WorkforceOperationsSnapshot } from '../../contracts/workforceOperations';
import '../../styles/operations-console.css';

const value = displayValue;

function toneForStatus(status: string): '' | 'live' | 'warn' | 'bad' {
  if (/healthy|running|active|online|ready|verified/i.test(status)) return 'live';
  if (/degraded|pending|queued|idle|warning|stale|partial/i.test(status)) return 'warn';
  if (/failed|error|offline|unavailable|blocked|critical|revoked/i.test(status)) return 'bad';
  return '';
}

function yesNoUnknown(input: boolean | null | undefined): string {
  return input === true ? 'YES' : input === false ? 'NO' : 'UNKNOWN';
}

export function WorkforceOperationsPage() {
  const [snapshot, setSnapshot] = useState<WorkforceOperationsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const rawValue = await api.getWorkforceOperationsSources();
      const raw = rawValue && typeof rawValue === 'object' ? rawValue as Record<string, unknown> : {};
      const next = buildWorkforceOperationsSnapshot(raw.execution, raw.bridge, raw.readModel);
      if (!raw.execution && !raw.bridge && !raw.readModel) throw new Error('No authoritative workforce operation source is available.');
      setSnapshot(next);
    } catch (e) { setError(e instanceof Error ? e.message : 'Workforce operations are unavailable.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); const id = window.setInterval(() => void load(), 20000); return () => window.clearInterval(id); }, [load]);

  const readModel = snapshot?.readModel as Record<string, any> | null;
  const workforce = readModel?.sections?.workforce?.data ?? readModel?.sources?.workforce ?? readModel?.workforce ?? {};
  const workers: any[] = Array.isArray(workforce?.workers) ? workforce.workers : Array.isArray(workforce?.worker_roster) ? workforce.worker_roster : [];
  const delegations: any[] = Array.isArray(workforce?.delegations) ? workforce.delegations : [];
  const plans: any[] = Array.isArray(workforce?.plans) ? workforce.plans : [];
  const decisions: any[] = Array.isArray(workforce?.decisions) ? workforce.decisions : [];
  const layers = snapshot?.layers ?? [];
  const bridge = snapshot?.bridge ?? {};

  const state = error ? (snapshot ? 'STALE' : 'UNKNOWN') : snapshot?.state ?? (loading ? 'LOADING' : 'UNKNOWN');
  const stateTone = error ? (snapshot ? 'warn' : 'bad') : snapshot?.state === 'HEALTHY' ? 'live' : snapshot?.state === 'DEGRADED' ? 'warn' : snapshot?.state === 'UNAVAILABLE' ? 'bad' : '';

  const topologyNodes = useMemo(() => {
    if (layers.length) {
      return layers.slice(0, 6).map((layer, index) => ({
        key: String(layer.name ?? layer.layer ?? `layer-${index}`),
        name: String(layer.name ?? layer.layer ?? `Layer ${index + 1}`),
        state: String(layer.status ?? (layer.healthy === false ? 'DEGRADED' : 'OBSERVED')),
      }));
    }
    return workers.slice(0, 6).map((worker, index) => ({
      key: String(worker.worker_id ?? worker.id ?? worker.name ?? `worker-${index}`),
      name: String(worker.name ?? worker.worker_id ?? worker.id ?? `Worker ${index + 1}`),
      state: String(worker.status ?? worker.state ?? 'UNKNOWN'),
    }));
  }, [layers, workers]);

  const distribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const worker of workers) {
      const key = String(worker.status ?? worker.state ?? 'UNKNOWN').toUpperCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    if (!counts.size) {
      for (const layer of layers) {
        const key = String(layer.status ?? (layer.healthy === false ? 'DEGRADED' : 'OBSERVED')).toUpperCase();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  }, [workers, layers]);
  const maxDistribution = distribution.reduce((max, [, count]) => Math.max(max, count), 0);

  const alerts = useMemo(() => {
    const list: Array<{ tone: '' | 'warn' | 'bad'; title: string; detail: string }> = [];
    if (error) list.push({ tone: snapshot ? 'warn' : 'bad', title: snapshot ? 'Workforce snapshot stale' : 'Workforce telemetry unavailable', detail: error });
    for (const layer of layers) {
      const status = String(layer.status ?? '');
      if (/fail|error|degraded|unavailable|critical/i.test(status)) {
        list.push({
          tone: /fail|error|unavailable|critical/i.test(status) ? 'bad' : 'warn',
          title: `${String(layer.name ?? layer.layer ?? 'Runtime layer')} is ${status.toUpperCase()}`,
          detail: 'Reported by the authoritative runtime layer list.',
        });
      }
    }
    for (const area of snapshot?.unavailableAreas ?? []) {
      list.push({ tone: '', title: `${area} not exposed`, detail: 'The authoritative read model did not return this area. No fallback value is invented.' });
    }
    return list;
  }, [error, snapshot, layers]);

  return <PageContainer>
    <div className="oc-page">
      <header className="oc-topbar">
        <div className="min-w-0">
          <div className="oc-eyebrow"><Bot className="mr-1 inline h-3.5 w-3.5" />KDO / COMMAND CENTER / WORKFORCE</div>
          <h1 className="oc-title">Workforce Operations</h1>
          <p className="oc-subtitle">AI agent management console. Observe workers, runtime layers, coordination and authority without creating a second execution plane. Missing metrics stay UNKNOWN.</p>
        </div>
        <div className="oc-pills">
          <span className={`oc-pill ${stateTone}`}><span className="oc-dot" />{state}</span>
          <span className="oc-pill"><Activity className="h-3 w-3" />Active runs {value(snapshot?.activeRuns)}</span>
          <span className="oc-pill"><Clock className="h-3 w-3" />Observed {snapshot?.observedAt ?? 'UNKNOWN'}</span>
          <button type="button" onClick={() => void load()} disabled={loading} className="oc-pill live disabled:opacity-50">
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />Refresh runtime
          </button>
        </div>
      </header>

      {error && <div role="status" className="oc-alert warn">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <div><div className="oc-alert-title">{snapshot ? 'WORKFORCE SNAPSHOT STALE' : 'WORKFORCE TELEMETRY UNAVAILABLE'}</div><div className="oc-alert-detail">{snapshot ? `Last successful workforce snapshot retained. ${error}` : error}</div></div>
      </div>}

      <div className="oc-grid oc-grid-main">
        <div className="oc-grid">
          <section className="oc-panel" aria-label="Active agent status">
            <div className="oc-panel-head">
              <div><div className="oc-eyebrow">ACTIVE AGENT STATUS</div><h2 className="oc-panel-title">Workforce roster</h2></div>
              <span className="oc-panel-note">{workers.length ? `${workers.length} WORKERS` : 'NOT EXPOSED'}</span>
            </div>
            {workers.length ? (
              <div className="oc-agent-grid">
                {workers.map((worker, index) => {
                  const status = value(worker.status ?? worker.state ?? 'UNKNOWN');
                  const tone = toneForStatus(status);
                  const meta = [
                    worker.role ?? worker.specialization ?? worker.capability,
                    worker.tasks != null ? `${value(worker.tasks)} tasks` : null,
                    worker.cpu != null ? `CPU ${value(worker.cpu)}%` : null,
                    worker.uptime != null ? `Uptime ${value(worker.uptime)}%` : null,
                  ].filter(Boolean).join(' · ') || 'Runtime metrics not exposed';
                  return (
                    <div className={`oc-agent ${tone}`} key={String(worker.worker_id ?? worker.id ?? worker.name ?? index)}>
                      <div className="oc-agent-name" title={value(worker.name ?? worker.worker_id ?? worker.id)}>{value(worker.name ?? worker.worker_id ?? worker.id)}</div>
                      <div className="oc-agent-meta" title={meta}>{meta}</div>
                      <div className="oc-agent-status"><span className="oc-dot" />{status}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="oc-empty">The authoritative read model does not expose a worker roster. No agents are fabricated here.</div>
            )}
          </section>

          <section className="oc-panel" aria-label="Live workflow topology">
            <div className="oc-panel-head">
              <div><div className="oc-eyebrow">LIVE WORKFLOW TOPOLOGY</div><h2 className="oc-panel-title">Runtime chain</h2></div>
              <span className="oc-panel-note">{layers.length ? 'RUNTIME LAYERS' : workers.length ? 'WORKER NODES' : 'NOT EXPOSED'}</span>
            </div>
            {topologyNodes.length ? (
              <>
                <div className="oc-topology" role="list" aria-label="Runtime topology nodes">
                  {topologyNodes.map((node, index) => (
                    <div className="contents" key={node.key}>
                      {index > 0 && <span className="oc-edge" aria-hidden="true" />}
                      <div className="oc-node" role="listitem" title={`${node.name} · ${node.state}`}>
                        <span className="oc-node-name">{node.name}</span>
                        <span className="oc-node-state">{node.state}</span>
                      </div>
                    </div>
                  ))}
                </div>
                {(layers.length > 6 || (!layers.length && workers.length > 6)) && <p className="oc-panel-note">+{Math.max(layers.length, workers.length) - 6} MORE NODES NOT SHOWN</p>}
              </>
            ) : (
              <div className="oc-empty">No runtime layers or worker nodes were exposed. Topology remains UNKNOWN.</div>
            )}
          </section>

          <section className="oc-panel" aria-label="Agent status distribution">
            <div className="oc-panel-head">
              <div><div className="oc-eyebrow">PERFORMANCE TRENDS</div><h2 className="oc-panel-title">Status distribution</h2></div>
              <span className="oc-panel-note">OBSERVED ROSTER</span>
            </div>
            {distribution.length ? (
              <div className="oc-bars" role="img" aria-label="Agent status distribution bars">
                {distribution.map(([label, count]) => {
                  const tone = toneForStatus(label);
                  return (
                    <div className="oc-bar" key={label} title={`${label}: ${count}`}>
                      <div className={`oc-bar-fill ${tone === 'warn' ? 'warn' : tone === 'bad' ? 'bad' : tone === '' ? 'muted' : ''}`} style={{ height: `${Math.max(8, Math.round((count / Math.max(1, maxDistribution)) * 100))}%` }} />
                      <div className="oc-bar-label">{label}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="oc-empty">No worker or layer status samples were exposed. Distribution remains UNKNOWN.</div>
            )}
            <p className="oc-panel-note mt-2">THROUGHPUT, RESPONSE TIME AND SUCCESS RATE ARE NOT EXPOSED BY THIS READ MODEL.</p>
          </section>
        </div>

        <div className="oc-grid">
          <section className="oc-panel" aria-label="System performance">
            <div className="oc-panel-head">
              <div><div className="oc-eyebrow">SYSTEM PERFORMANCE</div><h2 className="oc-panel-title">Runtime posture</h2></div>
              <Gauge className="h-4 w-4 text-[var(--kdo-cyan)]" />
            </div>
            <div className="oc-facts">
              <div className="oc-fact"><div className="oc-fact-label">Active runs</div><div className="oc-fact-value">{value(snapshot?.activeRuns)}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Certification</div><div className="oc-fact-value">{value(snapshot?.certification)}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Boot verified</div><div className="oc-fact-value">{yesNoUnknown(snapshot?.bootVerified)}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Canonical execution</div><div className="oc-fact-value">{yesNoUnknown(snapshot?.canonicalExecution)}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Parallel plane</div><div className="oc-fact-value">{snapshot?.parallelExecutionPlane === false ? 'FENCED' : 'UNKNOWN'}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Bridge authority</div><div className="oc-fact-value">{snapshot?.authorityGranted === false ? 'NOT GRANTED' : snapshot?.authorityGranted === true ? 'GRANTED' : 'UNKNOWN'}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Plans</div><div className="oc-fact-value">{plans.length || 'NOT EXPOSED'}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Decisions</div><div className="oc-fact-value">{decisions.length || 'NOT EXPOSED'}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Delegations</div><div className="oc-fact-value">{delegations.length || 'NOT EXPOSED'}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Observed at</div><div className="oc-fact-value">{value(snapshot?.observedAt)}</div></div>
            </div>
            <div className="oc-note mt-3"><LockKeyhole className="mr-1 inline h-3 w-3" />Observation does not grant authority. Pause, resume, takeover, budget change and emergency stop require explicit governed commands.</div>
          </section>

          <section className="oc-panel" aria-label="Active alerts">
            <div className="oc-panel-head">
              <div><div className="oc-eyebrow">ACTIVE ALERTS</div><h2 className="oc-panel-title">Attention required</h2></div>
              <AlertTriangle className="h-4 w-4 text-[var(--kdo-amber)]" />
            </div>
            {alerts.length ? (
              <div className="oc-alerts">
                {alerts.map((alert, index) => (
                  <div className={`oc-alert ${alert.tone}`} key={`${alert.title}-${index}`}>
                    <span className="oc-alert-dot" />
                    <div className="min-w-0"><div className="oc-alert-title">{alert.title}</div><div className="oc-alert-detail">{alert.detail}</div></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="oc-empty">No authoritative alert source is exposed by this read model. This is not a claim that no alerts exist.</div>
            )}
          </section>

          <section className="oc-panel" aria-label="Coordination and authority">
            <div className="oc-panel-head">
              <div><div className="oc-eyebrow">COORDINATION GRAPH</div><h2 className="oc-panel-title">Plans, decisions, delegation</h2></div>
              <GitBranch className="h-4 w-4 text-[var(--kdo-turquoise)]" />
            </div>
            <div className="oc-facts">
              <div className="oc-fact"><div className="oc-fact-label">Plans</div><div className="oc-fact-value">{plans.length || 'NOT EXPOSED'}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Decisions</div><div className="oc-fact-value">{decisions.length || 'NOT EXPOSED'}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Delegations</div><div className="oc-fact-value">{delegations.length || 'NOT EXPOSED'}</div></div>
              <div className="oc-fact"><div className="oc-fact-label">Bridge canonical</div><div className="oc-fact-value">{value(bridge?.canonical)}</div></div>
            </div>
            <p className="oc-panel-note mt-2">Coordination becomes authoritative only when workspace-scoped plan, decision and delegation records are exposed by the backend.</p>
          </section>
        </div>
      </div>

      <section className="oc-panel" aria-label="Backend evidence">
        <div className="oc-panel-head">
          <div><div className="oc-eyebrow">BACKEND EVIDENCE</div><h2 className="oc-panel-title">Truth layer</h2></div>
          <span className="oc-panel-note">AUTHORITY backend_observation · SIDE EFFECTS false</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(snapshot?.evidence ?? []).map((item) => <span className="oc-pill live" key={item}><CheckCircle2 className="h-3 w-3" />{item}</span>)}
          {!snapshot?.evidence.length && <span className="oc-empty">No backend evidence observed.</span>}
        </div>
        <div className="oc-divider" />
        <div className="flex flex-wrap items-center gap-2 text-[8px] text-[var(--kdo-text-faint)]">
          <span className="oc-pill"><Layers className="h-3 w-3" />{layers.length} runtime layers</span>
          <span className="oc-pill"><Users className="h-3 w-3" />{workers.length || 'no'} worker records</span>
          <span className="oc-pill"><Workflow className="h-3 w-3" />{snapshot?.activeRuns ?? 'unknown'} active runs</span>
          <span className="oc-pill"><ShieldCheck className="h-3 w-3" />{snapshot?.certification ?? 'NOT PROVEN'}</span>
        </div>
      </section>
    </div>
  </PageContainer>;
}

export default WorkforceOperationsPage;
