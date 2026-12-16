import { useMemo } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, BrainCircuit, CheckCircle2, CircleGauge, Command, Crosshair, Database, Eye, Gauge, GitBranch, KeyRound, Radio, Server, Shield, Sparkles, Terminal, Workflow, XCircle, Zap } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { describeFieldValue } from '../../lib/activityLanguage';
import { deriveTelemetryLink, formatAge, normalizeHealth } from '../../lib/observability';
import { formatTimestamp } from '../../utils/formatters';
import { useInvestigationWorkspaceStore } from '../../store/useInvestigationWorkspaceStore';

function Signal({ live, tone = 'cyan' }: { live: boolean; tone?: 'cyan'|'emerald'|'amber'|'rose' }) {
  const c = { cyan:'bg-cyan-300', emerald:'bg-emerald-300', amber:'bg-amber-300', rose:'bg-rose-300' }[tone];
  return <span className="cd-signal"><span className={cn(c, live && 'cd-signal-pulse')} /><span className={cn(c, !live && 'opacity-30')} /></span>;
}

function Module({ name, meta, icon, state, tone }: { name:string; meta:string; icon:React.ReactNode; state:string; tone:'cyan'|'emerald'|'amber'|'rose' }) {
  return <div className="cd-module">
    <div className="cd-module-icon">{icon}</div>
    <div className="min-w-0 flex-1"><div className="cd-module-name">{name}</div><div className="cd-module-meta">{meta}</div></div>
    <div className="cd-module-state"><Signal live={state !== 'UNKNOWN'} tone={tone}/><span>{state}</span></div>
  </div>;
}

export function CommandDeck() {
  const live = useStore(s => s.isUsingLiveBackendData);
  const ws = useStore(s => s.wsConnected);
  const lastSyncAt = useStore(s => s.lastSyncAt);
  const status = useStore(s => s.systemStatus);
  const healthMatrix = useStore(s => s.healthMatrix);
  const resources = useStore(s => s.systemResources);
  const workflows = useStore(s => s.workflows);
  const incidents = useStore(s => s.incidents);
  const activities = useStore(s => s.activities);
  const setCommandPaletteOpen = useStore(s => s.setCommandPaletteOpen);
  const lastCommand = useStore(s => s.lastCommand);
  const authority = useStore(s => s.authorityState);
  const health = normalizeHealth(status === 'operational' ? 'healthy' : status);
  const link = deriveTelemetryLink({ isConnected:Boolean(ws ?? live), isUsingLiveBackendData:live, lastSyncAt });
  const active = workflows.filter(w => w.status === 'running').length;
  const critical = incidents.filter(i => i.severity === 'critical' && i.status !== 'resolved').length;
  const recent = useMemo(() => [...activities].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0,5), [activities]);
  const attention = useMemo(() => [
    ...incidents.filter(i => i.status !== 'resolved').map(i => ({
      id: i.id, label: i.title, detail: `${describeFieldValue('severity', i.severity)} · ${describeFieldValue('status', i.status)}`, kind: 'incident' as const,
      tone: i.severity === 'critical' ? 'danger' as const : 'warn' as const,
      correlationId: i.correlationId,
    })),
    ...workflows.filter(w => w.status === 'failed' || w.status === 'paused').map(w => ({
      id: w.id, label: w.name, detail: `${describeFieldValue('status', w.status)} · ${w.category}`, kind: 'workflow' as const,
      tone: w.status === 'failed' ? 'danger' as const : 'warn' as const,
    })),
  ].slice(0, 6), [incidents, workflows]);
  const activeOps = useMemo(() => workflows.filter(w => ['running', 'queued'].includes(w.status)).sort((a,b) => (b.activeExecutions ?? 0) - (a.activeExecutions ?? 0)).slice(0, 6), [workflows]);
  const observedSubsystems = useMemo(() => healthMatrix.slice(0, 4).map((item) => ({ ...item, normalizedStatus: normalizeHealth(item.status) })), [healthMatrix]);
  const openInvestigation = useInvestigationWorkspaceStore(s => s.openInvestigation);
  const posture = health === 'healthy' ? 'NOMINAL' : health === 'unknown' ? 'UNKNOWN' : String(health).toUpperCase();
  const situationLine = !live ? 'Awaiting authoritative backend telemetry.' : critical > 0 ? `${critical} critical incident${critical === 1 ? '' : 's'} require operator attention.` : active > 0 ? `${active} workflow${active === 1 ? '' : 's'} currently executing.` : 'No critical incidents reported; execution is currently quiet.';

  return <section className="cd-shell" aria-label="KDO elite command deck">
    <div className="cd-noise" />
    <div className="cd-scanline" />
    <header className="cd-header">
      <div>
        <div className="cd-kicker"><span className="cd-kicker-mark"/> KDO / COMMAND DECK <span className="cd-version">CONTROL SURFACE 2.25.0</span></div>
        <div className="cd-headline-row"><h2>Mission Command</h2><span className={cn('cd-posture', health === 'healthy' ? 'nominal' : health === 'unknown' ? 'unknown' : 'alert')}><Signal live={link === 'live'} tone={health === 'healthy' ? 'emerald' : 'amber'}/>{posture}</span></div>
        <p>Observe the organism. Govern the system. Execute only through authoritative policy.</p>
      </div>
      <button className="cd-command" onClick={() => setCommandPaletteOpen(true)}><Command className="w-4 h-4"/><span>COMMAND</span><kbd>⌘ K</kbd></button>
    </header>

    <div className="cd-operator-strip" aria-label="Operator command status">
      <div className="cd-operator-cell">
        <span className="cd-label">COMMAND READINESS</span>
        <b className={authority.commandReady ? 'ok' : 'warn'}>{authority.commandReady ? 'READY' : 'BLOCKED'}</b>
        <small>{authority.commandAuthority || 'authority not established'}</small>
      </div>
      <div className="cd-operator-cell">
        <span className="cd-label">LAST COMMAND</span>
        <b>{lastCommand?.id || 'NONE'}</b>
        <small>{lastCommand ? `${describeFieldValue('status', lastCommand.lifecycle)} · ${formatAge(lastCommand.at)}` : 'No command dispatched in this session'}</small>
      </div>
      <div className="cd-operator-cell">
        <span className="cd-label">EVIDENCE POSTURE</span>
        <b className={live ? 'ok' : 'warn'}>{live ? 'OBSERVED' : 'WAITING'}</b>
        <small>{live ? 'backend-authoritative telemetry available' : 'no authoritative telemetry sample'}</small>
      </div>
    </div>

    <section className="cd-situation" aria-labelledby="cd-situation-title">
      <div className="cd-section-kicker"><span>01</span> CURRENT SITUATION</div>
      <div className="cd-situation-main">
        <div><h3 id="cd-situation-title">{situationLine}</h3><p>{live ? 'The command deck is showing backend-observed state. Unknown data is not synthesized into green status.' : 'Connect to the backend to establish an authoritative operational picture.'}</p></div>
        <div className="cd-situation-metrics"><div><b>{active}</b><span>ACTIVE FLOWS</span></div><div><b>{critical}</b><span>CRITICAL</span></div><div><b>{activities.length}</b><span>ACTIVITY BUFFER</span></div></div>
      </div>
    </section>

    <section className="cd-readiness" aria-label="Command readiness matrix">
      <div className="cd-readiness-head">
        <div><span className="cd-label">04 / CONTROL PLANE READINESS</span><h3>Can KDO safely observe and act?</h3></div>
        <span className={cn('cd-readiness-badge', authority.commandReady ? 'ready' : 'blocked')}><span />{authority.commandReady ? 'DISPATCH READY' : 'DISPATCH BLOCKED'}</span>
      </div>
      <div className="cd-readiness-grid">
        <div className="cd-readiness-item"><div className="cd-readiness-icon"><KeyRound /></div><div><b>AUTHORITY</b><small>{authority.commandAuthority}</small></div><span className={authority.authorized ? 'ok' : 'bad'}>{authority.authorized ? 'VALID' : 'DENIED'}</span></div>
        <div className="cd-readiness-item"><div className="cd-readiness-icon"><Database /></div><div><b>KCPG REST</b><small>{authority.rest.toUpperCase()}</small></div><span className={authority.rest === 'healthy' ? 'ok' : 'bad'}>{authority.rest === 'healthy' ? 'REACHABLE' : 'BLOCKED'}</span></div>
        <div className="cd-readiness-item"><div className="cd-readiness-icon"><Eye /></div><div><b>TELEMETRY</b><small>{authority.telemetry.toUpperCase()}</small></div><span className={authority.telemetry === 'fresh' ? 'ok' : 'warn'}>{authority.telemetry === 'fresh' ? 'FRESH' : authority.telemetry.toUpperCase()}</span></div>
        <div className="cd-readiness-item"><div className="cd-readiness-icon"><CircleGauge /></div><div><b>ORGANISM</b><small>{authority.organism.toUpperCase()}</small></div><span className={authority.organism === 'healthy' ? 'ok' : authority.organism === 'unreachable' ? 'bad' : 'warn'}>{authority.organism === 'healthy' ? 'HEALTHY' : authority.organism.toUpperCase()}</span></div>
      </div>
    </section>

    <div className="cd-statusbar">
      <div><span>FEED</span><b>{link === 'live' ? 'AUTHORITATIVE' : link.toUpperCase()}</b></div>
      <div><span>LAST SYNC</span><b>{lastSyncAt ? formatAge(lastSyncAt) : '—'}</b></div>
      <div><span>REALTIME</span><b className={ws ? 'ok' : ''}>{ws ? 'CONNECTED' : 'DISCONNECTED'}</b></div>
      <div><span>CRITICAL</span><b className={critical ? 'danger' : ''}>{live || critical ? critical : '—'}</b></div>
      <div><span>ACTIVE FLOWS</span><b>{workflows.length ? active : '—'}</b></div>
    </div>

    <div className="cd-section-kicker cd-section-kicker-grid"><span>02</span> OPERATIONS & ATTENTION</div>
    <div className="cd-ops-grid">
      <div className="cd-card cd-attention">
        <div className="cd-card-head"><div><span className="cd-label">ATTENTION REQUIRED</span><h3>Operator queue</h3></div><AlertTriangle className="w-4 h-4 text-amber-300"/></div>
        {attention.length ? <div className="cd-attention-list">{attention.map(item => <button key={`${item.kind}-${item.id}`} className={cn('cd-attention-row', item.tone)} onClick={() => item.kind === 'incident' && openInvestigation({ kind: 'incident', id: item.id, label: item.label, correlationId: item.correlationId })}>
          {item.tone === 'danger' ? <XCircle/> : <AlertTriangle/>}<span><b>{item.label}</b><small>{item.detail}</small></span><ArrowUpRight/>
        </button>)}</div> : <div className="cd-clear-state"><CheckCircle2/><div><b>NO ATTENTION ITEMS</b><span>No unresolved incidents or paused/failed workflows are reported.</span></div></div>}
      </div>

      <div className="cd-card cd-active">
        <div className="cd-card-head"><div><span className="cd-label">ACTIVE OPERATIONS</span><h3>Execution now</h3></div><Workflow className="w-4 h-4 text-cyan-400"/></div>
        {activeOps.length ? <div className="cd-active-list">{activeOps.map(w => <div className="cd-active-row" key={w.id}><span className="cd-active-dot"/><div><b>{w.name}</b><small>{describeFieldValue('status', w.status)} · {w.runtime} · {w.activeExecutions ?? 0} execution{(w.activeExecutions ?? 0) === 1 ? '' : 's'}</small></div><span className="cd-active-throughput">{w.throughput || '—'}</span></div>)}</div> : <div className="cd-clear-state"><Radio/><div><b>NO ACTIVE FLOWS</b><span>{live ? 'The backend reports no running or queued workflows.' : 'Authoritative execution state is not available.'}</span></div></div>}
      </div>
    </div>

    <section className="cd-capacity" aria-label="Live capacity telemetry">
      <div className="cd-capacity-title"><span className="cd-label">LIVE CAPACITY</span><small>{live ? 'AUTHORITATIVE SAMPLE' : 'NO AUTHORITATIVE SAMPLE'}</small></div>
      {[['CPU', resources.cpu_percent], ['MEMORY', resources.memory_percent], ['DISK', resources.disk_percent]].map(([label, value]) => { const n = Number(value) || 0; return <div className="cd-capacity-meter" key={String(label)}><div><span>{label}</span><b>{live ? `${Math.round(n)}%` : '—'}</b></div><div className="cd-capacity-track"><i style={{ width: `${Math.min(100, Math.max(0, n))}%` }} /></div></div>; })}
    </section>

    <div className="cd-section-kicker cd-section-kicker-grid"><span>03</span> SYSTEM POSTURE</div>
    <div className="cd-grid">
      <div className="cd-card cd-constellation">
        <div className="cd-card-head"><div><span className="cd-label">SUBSYSTEM CONSTELLATION</span><h3>Organism posture</h3></div><Crosshair className="w-4 h-4 text-cyan-400"/></div>
        <div className="cd-orbit">
          <div className="cd-orbit-ring ring-a"/><div className="cd-orbit-ring ring-b"/><div className="cd-core"><BrainCircuit/><span>CORE</span><small>{live ? 'OBSERVED' : 'NO FEED'}</small></div>
          {observedSubsystems.map((item, index) => {
            const tone = item.normalizedStatus === 'healthy' ? 'emerald' : ['critical', 'unhealthy', 'offline'].includes(item.normalizedStatus) ? 'rose' : ['warning', 'degraded', 'stale'].includes(item.normalizedStatus) ? 'amber' : 'cyan';
            const label = String(item.service || 'Unknown service');
            const Icon = /director|brain|intelligence/i.test(label) ? BrainCircuit : /guardian|security|policy/i.test(label) ? Shield : /council|governance|branch/i.test(label) ? GitBranch : /workflow|circulation|dfmo|worker/i.test(label) ? Workflow : /gateway|realtime|socket/i.test(label) ? Radio : /database|storage|postgres|supabase/i.test(label) ? Database : Gauge;
            return <div className={cn('cd-node', `n${index + 1}`)} key={label} title={`${label}: ${describeFieldValue('status', item.status || 'unknown')}`}><Icon/><span className="cd-node-name">{label}</span><span className={cn('cd-node-state', tone === 'emerald' ? 'text-emerald-300' : tone === 'amber' ? 'text-amber-200' : tone === 'rose' ? 'text-rose-300' : 'text-cyan-200')}>{String(item.status || 'UNKNOWN').toUpperCase()}</span></div>;
          })}
          {!observedSubsystems.length && <div className="cd-orbit-unknown" role="status">No backend service inventory reported · UNKNOWN</div>}
        </div>
        <div className="cd-modules">
          {observedSubsystems.map((item) => {
            const tone = item.normalizedStatus === 'healthy' ? 'emerald' : ['critical', 'unhealthy', 'offline'].includes(item.normalizedStatus) ? 'rose' : ['warning', 'degraded', 'stale'].includes(item.normalizedStatus) ? 'amber' : 'cyan';
            const latency = Number.isFinite(item.latency_ms) ? `${item.latency_ms} ms observed latency` : 'latency not reported';
            return <Module key={item.service} name={item.service || 'Unknown service'} meta={latency} icon={<Server/>} state={String(item.status || 'UNKNOWN').toUpperCase()} tone={tone}/>;
          })}
          {!observedSubsystems.length && <div className="cd-empty"><Radio/><span>Subsystem health is UNKNOWN until the backend supplies a service inventory.</span></div>}
        </div>
      </div>

      <div className="cd-card cd-command-card">
        <div className="cd-card-head"><div><span className="cd-label">GOVERNANCE GATE</span><h3>Authorized actions</h3></div><Shield className="w-4 h-4 text-emerald-400"/></div>
        <div className="cd-gate"><div className="cd-gate-icon"><Shield/></div><div><b>POLICY FIRST</b><span>AI proposes · policy decides · gateway executes</span></div></div>
        <button className="cd-action" onClick={() => setCommandPaletteOpen(true)}><Terminal/><span><b>Open command palette</b><small>Inspect available governed commands</small></span><span>→</span></button>
        <button className="cd-action" onClick={() => setCommandPaletteOpen(true)}><Zap/><span><b>Run diagnostics</b><small>Use backend-authoritative checks</small></span><span>→</span></button>
        <div className="cd-footnote"><Radio/> No command is considered successful until backend verification is received.</div>
      </div>

      <div className="cd-card cd-telemetry">
        <div className="cd-card-head"><div><span className="cd-label">RESOURCE TELEMETRY</span><h3>Observed signals</h3></div><Activity className="w-4 h-4 text-cyan-400"/></div>
        <div className="cd-bars">
          {[["CPU",resources?.cpu_percent],["MEMORY",resources?.memory_percent]].map(([label,value]) => <div className="cd-bar" key={String(label)}><div><span>{label}</span><b>{typeof value === 'number' ? `${value.toFixed(1)}%` : '—'}</b></div><div className="cd-track"><i style={{width:typeof value === 'number' ? `${Math.max(0,Math.min(100,value))}%` : '0%'}}/></div><small>{live ? 'backend observed' : 'awaiting authoritative telemetry'}</small></div>)}
        </div>
      </div>

      <div className="cd-card cd-timeline">
        <div className="cd-card-head"><div><span className="cd-label">DECISION TIMELINE</span><h3>Recent system activity</h3></div><Sparkles className="w-4 h-4 text-purple-400"/></div>
        {recent.length ? <div className="cd-events">{recent.map(item => <div className="cd-event" key={item.id}><span className="cd-event-dot"/><div><div className="cd-event-top"><b>{item.type}</b><time>{formatTimestamp(item.timestamp)}</time></div><p>{item.message}</p></div></div>)}</div> : <div className="cd-empty"><AlertTriangle/><span>No authoritative activity events reported.</span></div>}
      </div>
    </div>
  </section>;
}
