import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, AlertTriangle, ArrowDownRight, BrainCircuit, Gauge, GitBranch, Orbit, RefreshCw, ShieldCheck, Waypoints } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { DirectorCognitionAuthorityPanel } from './DirectorCognitionAuthorityPanel';

type Feed = { value: any | null; error: string | null; observedAt: number | null; attemptedAt: number | null };
type FeedKey = 'state' | 'world' | 'priorities' | 'causal' | 'learner' | 'intelligence';
type FeedMap = Record<FeedKey, Feed>;
const EMPTY: Feed = { value: null, error: null, observedAt: null, attemptedAt: null };

function unwrap(value: any): any { return value?.data?.data ?? value?.data ?? value; }
function errorOf(value: any): string | null {
  const payload = unwrap(value);
  if (value?.ok === false || payload?.ok === false) return String(value?.message ?? payload?.message ?? value?.error ?? payload?.error ?? payload?.status ?? 'Read not confirmed');
  return typeof payload?.error === 'string' ? payload.error : null;
}
function obj(value: any): Record<string, any> { return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
function num(value: any): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN;
  return Number.isFinite(n) ? n : null;
}
function metric(value: any, suffix = ''): string { const n = num(value); return n === null ? 'UNKNOWN' : n.toLocaleString() + suffix; }
function Card({ title, subtitle, source, icon, feed, children }: { title: string; subtitle: string; source: string; icon: ReactNode; feed: Feed; children: ReactNode }) {
  const feedStatus = feedState(feed);
  const stateClass = feedStatus === 'STALE' ? 'is-stale' : feedStatus === 'UNAVAILABLE' ? 'is-error' : feedStatus === 'OBSERVED' ? 'is-observed' : 'is-unknown';
  return <section className="dx-ooda-card">
    <div className="dx-ooda-card__head"><span className="dx-ooda-card__icon">{icon}</span><div><h3>{title}</h3><p>{subtitle}</p><span className="dx-ooda-card__freshness">Last successful read · {lastRead(feed)}</span><span className="dx-ooda-card__source">{source}</span></div><span className={`dx-ooda-card__state ${stateClass}`}>{feedStatus}</span></div>
    {feed.error && <div className="dx-ooda-card__error"><AlertTriangle size={13}/><span><strong>{feed.value !== null ? 'Refresh failed; last successful value retained. ' : 'Source read failed. '}</strong>{feed.error}</span></div>}
    {children}
  </section>;
}
function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="dx-ooda-metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
function objectEntries(value: any): [string, any][] { return Object.entries(obj(value)); }
function feedState(feed: Feed): 'STALE' | 'UNAVAILABLE' | 'OBSERVED' | 'UNKNOWN' {
  return feed.error ? (feed.value !== null ? 'STALE' : 'UNAVAILABLE') : feed.value !== null ? 'OBSERVED' : 'UNKNOWN';
}
function lastRead(feed: Feed): string { return feed.observedAt ? new Date(feed.observedAt).toLocaleString() : 'No successful read yet'; }

export function DirectorCognitionPanel({ platformAuthority }: { platformAuthority: any }) {
  const [feeds, setFeeds] = useState<FeedMap>({ state: EMPTY, world: EMPTY, priorities: EMPTY, causal: EMPTY, learner: EMPTY, intelligence: EMPTY });
  const [refreshing, setRefreshing] = useState(false);
  const [refreshAttemptAt, setRefreshAttemptAt] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const sources: [FeedKey, () => Promise<any>][] = [
      ['state', api.getDirectorOodaState],
      ['world', api.getDirectorOodaWorldModel],
      ['priorities', api.getDirectorOodaPriorities],
      ['causal', api.getDirectorOodaCausalInsights],
      ['learner', api.getDirectorOodaLearnerReport],
      ['intelligence', api.getDirectorOodaIntelligenceReport],
    ];
    const results = await Promise.all(sources.map(async ([key, load]) => {
      const attemptedAt = Date.now();
      try {
        const response = await load();
        const error = errorOf(response);
        const value = unwrap(response);
        return [key, { value: error || value == null ? null : value, error, observedAt: error || value == null ? null : Date.now(), attemptedAt }] as const;
      } catch (error) {
        return [key, { value: null, error: error instanceof Error ? error.message : 'OODA read failed', observedAt: null, attemptedAt }] as const;
      }
    }));
    setFeeds((current) => {
      const next = { ...current };
      for (const [key, result] of results) next[key] = result.value !== null ? result : { ...result, value: current[key].value, observedAt: current[key].observedAt };
      return next;
    });
    setRefreshAttemptAt(Date.now());
    setRefreshing(false);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const loop = obj(feeds.state.value?.state);
  const world = obj(feeds.world.value?.world_model);
  const worldStatus = obj(world.status);
  const loopMetrics = obj(loop.metrics);
  const report = obj(feeds.intelligence.value?.report);
  const reportMetrics = obj(report.metrics);
  const learner = obj(feeds.learner.value?.report);
  const priorities = objectEntries(feeds.priorities.value?.priorities).sort((a, b) => (num(b[1]) ?? -Infinity) - (num(a[1]) ?? -Infinity)).slice(0, 8);
  const causal = objectEntries(feeds.causal.value?.insights).slice(0, 6);
  const topExpectations = Array.isArray(world.top_expectations) ? world.top_expectations.slice(0, 8) : [];
  const expectations = topExpectations.length ? topExpectations.map((item: any) => ({
    key: String(item?.signal ?? 'Signal'), samples: item?.samples, success: item?.success_rate,
  })) : objectEntries(world.expectations).slice(0, 8).map(([key, item]) => ({
    key, samples: item?.samples, success: item?.expected_success_rate,
  }));
  const unavailable = Object.values(feeds).every((feed) => feed.value === null && feed.error !== null);

  return <div className="dx-ooda-workspace">
    <DirectorCognitionAuthorityPanel platformAuthority={platformAuthority}/>
    <section className="dx-ooda-hero">
      <div className="dx-ooda-hero__top">
        <div><div className="dx-ooda-eyebrow"><Orbit size={13}/> AUTONOMOUS LOOP · OODA INTROSPECTION</div><h2>Situational intelligence</h2><p>Inspect the existing world model, adaptive loop state, observation priorities and causal learning signals.</p></div>
        <button type="button" onClick={() => void refresh()} disabled={refreshing} className="dx-ooda-refresh"><RefreshCw size={13} className={refreshing ? 'animate-spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh evidence'}</button>
      </div>
      <div className="dx-ooda-boundary"><ShieldCheck size={15}/><span><strong>Read-only OODA evidence.</strong> This surface reflects the existing Autonomous Loop endpoints. It is not a live readout of the newer advanced cognition engine until that engine exposes its own verified read contract.</span></div>
      <div className="dx-ooda-statusline"><span className={loop.phase === 'running' ? 'is-running' : loop.phase === 'stopped' ? 'is-stopped' : 'is-unknown'}/><strong>{String(loop.phase ?? 'UNKNOWN').toUpperCase()}</strong><span>Loop phase</span><i/><span>Last refresh attempt {refreshAttemptAt ? new Date(refreshAttemptAt).toLocaleTimeString() : 'not yet attempted'}</span><span className="dx-ooda-statusline__scope">AUTHENTICATED READS</span></div>
    </section>

    {unavailable && <div className="dx-ooda-unavailable"><AlertTriangle size={15}/>OODA endpoints did not return usable evidence. No healthy state, empty state or zero metrics are inferred.</div>}

    <div className="dx-ooda-metrics">
      <Metric label="LOOP INTERVAL" value={metric(loop.current_interval_seconds, 's')} detail="Current adaptive tick interval"/>
      <Metric label="QUEUE PRESSURE" value={num(loop.queue_pressure) === null ? 'UNKNOWN' : (Number(loop.queue_pressure) * 100).toFixed(1) + '%'} detail="Reported event queue pressure"/>
      <Metric label="WORLD VOLATILITY" value={num(loop.volatility) === null ? 'UNKNOWN' : (Number(loop.volatility) * 100).toFixed(1) + '%'} detail="OODA signal volatility"/>
      <Metric label="MODEL EXPECTATIONS" value={metric(worldStatus.expectations_learned)} detail="Expectations tracked by this world model"/>
    </div>

    <div className="dx-ooda-grid">
      <Card title="World model" subtitle="Learned expectations · observed signal patterns" source="GET /director/ooda/world-model" icon={<BrainCircuit size={15}/>} feed={feeds.world}>
        <div className="dx-ooda-statrow"><div><span>Observations</span><strong>{metric(worldStatus.total_observations)}</strong></div><div><span>Model age</span><strong>{metric(worldStatus.model_age_hours, 'h')}</strong></div><div><span>Volatility</span><strong>{num(world.current_volatility) === null ? 'UNKNOWN' : (Number(world.current_volatility) * 100).toFixed(1) + '%'}</strong></div></div>
        <div className="dx-ooda-listhead">TOP EXPECTATIONS <span>{feeds.world.value ? expectations.length + ' reported' : 'UNKNOWN'}</span></div>
        {expectations.length ? <div className="dx-ooda-rows">{expectations.map((item: any) => <div className="dx-ooda-row" key={item.key}><strong title={item.key}>{item.key}</strong><span>{item.samples == null ? 'Samples —' : metric(item.samples) + ' samples'}</span><small>{item.success == null ? 'Success rate —' : (Number(item.success) * 100).toFixed(1) + '% success'}</small></div>)}</div> : <div className="dx-ooda-empty">{feeds.world.value ? 'No expectations were reported.' : 'World model evidence not observed.'}</div>}
      </Card>

      <Card title="Adaptive OODA loop" subtitle="Orientation · deviations · adaptive cadence" source="GET /director/ooda/state" icon={<Activity size={15}/>} feed={feeds.state}>
        <div className="dx-ooda-statrow"><div><span>Model updates</span><strong>{metric(loopMetrics.world_model_updates)}</strong></div><div><span>Deviations</span><strong>{metric(loopMetrics.deviations_detected)}</strong></div><div><span>Adaptive speedups</span><strong>{metric(loopMetrics.adaptive_speedups)}</strong></div></div>
        <div className="dx-ooda-listhead">FEEDBACK SIGNALS</div>
        <div className="dx-ooda-kv"><div><span>Implicit decisions</span><strong>{metric(loopMetrics.implicit_decisions)}</strong></div><div><span>Explicit decisions</span><strong>{metric(loopMetrics.explicit_decisions)}</strong></div><div><span>Orientation reshapes</span><strong>{metric(loopMetrics.orientation_reshapes)}</strong></div></div>
        <div className="dx-ooda-loop">{['OBSERVE', 'ORIENT', 'DECIDE', 'ACT', 'LEARN'].map((step, index) => <span key={step}><b>{String(index + 1).padStart(2, '0')}</b>{step}</span>)}</div>
      </Card>

      <Card title="Observation priorities" subtitle="Signals receiving higher attention" source="GET /director/ooda/priorities" icon={<Waypoints size={15}/>} feed={feeds.priorities}>
        {priorities.length ? <div className="dx-ooda-priorities">{priorities.map(([name, value]) => <div key={name}><span title={name}>{name}</span><strong>{num(value) === null ? 'UNKNOWN' : Number(value).toFixed(3)}</strong></div>)}</div> : <div className="dx-ooda-empty">{feeds.priorities.value ? 'No priority signals were reported.' : 'Priority evidence not observed.'}</div>}
      </Card>

      <Card title="Causal intelligence" subtitle="Observed cause-to-effect relationships" source="GET /director/ooda/causal-insights" icon={<GitBranch size={15}/>} feed={feeds.causal}>
        {causal.length ? <div className="dx-ooda-causal">{causal.map(([cause, item]) => <div key={cause}><strong>{cause}</strong><span>{Array.isArray(item?.effects) ? item.effects.slice(0, 4).map((effect: any) => String(effect?.effect ?? effect?.name ?? effect)).join(' · ') : 'Effects not supplied'}</span><small>{item?.total_observations == null ? 'Observation count unknown' : metric(item.total_observations) + ' observations'}</small></div>)}</div> : <div className="dx-ooda-empty">{feeds.causal.value ? 'No causal relationships were reported.' : 'Causal evidence not observed.'}</div>}
      </Card>
    </div>

    <section className="dx-ooda-learning">
      <div className="dx-ooda-learning__head"><div><div className="dx-ooda-eyebrow"><Gauge size={12}/> LEARNING & INTELLIGENCE REPORT</div><h3>Learning performance</h3></div><span className="dx-ooda-learning__tag">EXISTING AUTONOMOUS LOOP</span></div>
      <div className="dx-ooda-learning__metrics">
        <Metric label="EVENTS PROCESSED" value={metric(reportMetrics.events_processed)} detail="Reported by intelligence report"/>
        <Metric label="DECISIONS MADE" value={metric(reportMetrics.decisions_made)} detail="Reported loop decisions"/>
        <Metric label="VERIFIED OUTCOMES" value={metric(reportMetrics.verified_outcomes_learned)} detail="Outcome feedback count"/>
        <Metric label="PATTERNS LEARNED" value={metric(reportMetrics.patterns_learned ?? learner?.intelligence?.patterns_learned)} detail="Patterns retained in this loop"/>
      </div>
      <div className="dx-ooda-learning__sources"><span><strong>Intelligence report</strong> · GET /director/ooda/intelligence-report · {feedState(feeds.intelligence)} · Last good read {lastRead(feeds.intelligence)}</span><span><strong>Learner report</strong> · GET /director/ooda/learner-report · {feedState(feeds.learner)} · Last good read {lastRead(feeds.learner)}</span></div>
      <div className="dx-ooda-learning__foot"><span>Confidence {num(reportMetrics.confidence) === null ? 'UNKNOWN' : (Number(reportMetrics.confidence) * 100).toFixed(1) + '%'}</span><span>Successful decisions {metric(reportMetrics.decisions_successful)}</span><span>Predictions made {metric(reportMetrics.predictions_made)}</span><span>Bayesian model {metric(learner?.bayesian?.updates ?? learner?.bayesian?.observations, ' updates')}</span></div>
      {feeds.learner.error && <div className="dx-ooda-note"><AlertTriangle size={12}/>Learner report {feedState(feeds.learner).toLowerCase()}: {feeds.learner.error}</div>}
      {feeds.intelligence.error && <div className="dx-ooda-note"><AlertTriangle size={12}/>Intelligence report {feedState(feeds.intelligence).toLowerCase()}: {feeds.intelligence.error}</div>}
    </section>

    <div className="dx-ooda-footer"><ArrowDownRight size={13}/> These OODA diagnostics are a separate evidence stream from Director cognition PR #514. Missing records remain unknown; this read-only surface confers no mission-admission or execution authority.</div>
  </div>;
}

export default DirectorCognitionPanel;
