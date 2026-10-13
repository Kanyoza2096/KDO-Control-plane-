import { useMemo } from 'react';
import { Activity, AlertTriangle, BrainCircuit, Command, Crosshair, Gauge, GitBranch, Radio, Shield, Sparkles, Terminal, Workflow, Zap } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { deriveTelemetryLink, formatAge, normalizeHealth } from '../../lib/observability';
import { formatTimestamp } from '../../utils/formatters';

function Signal({ live, tone = 'cyan' }: { live: boolean; tone?: 'cyan'|'emerald'|'amber'|'rose' }) {
  const c = { cyan:'bg-cyan-300', emerald:'bg-emerald-300', amber:'bg-amber-300', rose:'bg-rose-300' }[tone];
  return <span className="cd-signal"><span className={cn(c, live ? 'cd-signal-pulse' : 'opacity-40')} /><span className={cn(c, !live && 'opacity-30')} /></span>;
}

function Module({ name, meta, icon, state, tone }: { name:string; meta:string; icon:React.ReactNode; state:string; tone:'cyan'|'emerald'|'amber'|'rose' }) {
  const confirmedHealthy = ['HEALTHY', 'UP', 'OPERATIONAL', 'ONLINE', 'READY', 'AVAILABLE'].includes(state);
  return <div className="cd-module">
    <div className="cd-module-icon">{icon}</div>
    <div className="min-w-0 flex-1"><div className="cd-module-name">{name}</div><div className="cd-module-meta">{meta}</div></div>
    <div className="cd-module-state"><Signal live={confirmedHealthy} tone={tone}/><span>{state}</span></div>
  </div>;
}

export function CommandDeck() {
  const live = useStore(s => s.isUsingLiveBackendData);
  const ws = useStore(s => s.wsConnected);
  const lastSyncAt = useStore(s => s.lastSyncAt);
  const status = useStore(s => s.systemStatus);
  const resources = useStore(s => s.systemResources);
  const healthMatrix = useStore(s => s.healthMatrix);
  const workflows = useStore(s => s.workflows);
  const incidents = useStore(s => s.incidents);
  const activities = useStore(s => s.activities);
  const setCommandPaletteOpen = useStore(s => s.setCommandPaletteOpen);
  const health = normalizeHealth(status === 'operational' ? 'healthy' : status);
  const link = deriveTelemetryLink({ isConnected:Boolean(ws ?? live), isUsingLiveBackendData:live, lastSyncAt });
  const active = workflows.filter(w => w.status === 'running').length;
  const critical = incidents.filter(i => i.severity === 'critical' && i.status !== 'resolved').length;
  const recent = useMemo(() => [...activities].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0,5), [activities]);
  const posture = health === 'healthy' ? 'NOMINAL' : health === 'unknown' ? 'UNKNOWN' : String(health).toUpperCase();
  const observedServiceState = (terms: string[]) => {
    const match = healthMatrix.find(item => {
      const name = String(item.service || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      return terms.some(term => name.includes(term));
    });
    return match?.status ? String(match.status).toUpperCase() : 'UNKNOWN';
  };
  const toneForState = (state: string, fallback: 'cyan'|'emerald'|'amber'|'rose') => {
    if (['HEALTHY', 'UP', 'OPERATIONAL', 'ONLINE', 'READY', 'AVAILABLE'].includes(state)) return 'emerald' as const;
    if (['DEGRADED', 'WARNING', 'STALE', 'UNKNOWN', 'NOT REPORTED'].includes(state)) return 'amber' as const;
    if (['CRITICAL', 'DOWN', 'UNHEALTHY', 'OFFLINE', 'ERROR', 'ATTENTION'].includes(state)) return 'rose' as const;
    return fallback;
  };

  return <section className="cd-shell" aria-label="KDO elite command deck">
    <div className="cd-noise" />
    <div className="cd-scanline" />
    <header className="cd-header">
      <div>
        <div className="cd-kicker"><span className="cd-kicker-mark"/> KDO / COMMAND DECK <span className="cd-version">CONTROL SURFACE 2.16.3</span></div>
        <div className="cd-headline-row"><h2>Mission Command</h2><span className={cn('cd-posture', health === 'healthy' ? 'nominal' : health === 'unknown' ? 'unknown' : 'alert')}><Signal live={link === 'live'} tone={health === 'healthy' ? 'emerald' : 'amber'}/>{posture}</span></div>
        <p>Observe the organism. Govern the system. Execute only through authoritative policy.</p>
      </div>
      <button className="cd-command" onClick={() => setCommandPaletteOpen(true)}><Command className="w-4 h-4"/><span>COMMAND</span><kbd>⌘ K</kbd></button>
    </header>

    <div className="cd-statusbar">
      <div><span>FEED</span><b>{link === 'live' ? 'AUTHORITATIVE' : link.toUpperCase()}</b></div>
      <div><span>LAST SYNC</span><b>{lastSyncAt ? formatAge(lastSyncAt) : '—'}</b></div>
      <div><span>REALTIME</span><b className={ws ? 'ok' : ''}>{ws ? 'CONNECTED' : 'DISCONNECTED'}</b></div>
      <div><span>CRITICAL</span><b className={critical ? 'danger' : ''}>{live || critical ? critical : '—'}</b></div>
      <div><span>ACTIVE FLOWS</span><b>{workflows.length ? active : '—'}</b></div>
    </div>

    <div className="cd-grid">
      <div className="cd-card cd-constellation">
        <div className="cd-card-head"><div><span className="cd-label">SUBSYSTEM CONSTELLATION</span><h3>Organism posture</h3></div><Crosshair className="w-4 h-4 text-cyan-400"/></div>
        <div className="cd-orbit" aria-label="Backend-observed service topology">
          <div className="cd-orbit-ring ring-a"/><div className="cd-orbit-ring ring-b"/><div className="cd-core"><BrainCircuit/><span>CORE</span><small>{healthMatrix.length ? `${healthMatrix.length} SERVICES` : 'NO INVENTORY'}</small></div>
          {healthMatrix.slice(0, 4).map((item, index) => {
            const name = String(item.service || 'Unknown service');
            const normalizedName = name.toLowerCase().replace(/[^a-z0-9]/g, '');
            const state = String(item.status || 'UNKNOWN').toUpperCase();
            const tone = toneForState(state, 'cyan');
            const healthy = ['HEALTHY', 'UP', 'OPERATIONAL', 'ONLINE', 'READY', 'AVAILABLE'].includes(state);
            const Icon = normalizedName.includes('director') ? BrainCircuit
              : normalizedName.includes('guardian') || normalizedName.includes('security') ? Shield
              : normalizedName.includes('council') ? GitBranch
              : normalizedName.includes('workflow') || normalizedName.includes('circulation') || normalizedName.includes('dfmo') ? Workflow
              : normalizedName.includes('metric') || normalizedName.includes('telemetry') ? Activity
              : normalizedName.includes('gateway') ? Radio : Gauge;
            return <div className={`cd-node n${index + 1}`} key={name} title={`${name}: ${state}`}>
              <span className="cd-node-icon"><Icon aria-hidden="true"/></span>
              <span className="cd-node-name">{name}</span>
              <span className={cn('cd-node-state', tone === 'emerald' ? 'text-emerald-300' : tone === 'amber' ? 'text-amber-200' : tone === 'rose' ? 'text-rose-300' : 'text-cyan-200')}>
                <Signal live={healthy} tone={tone}/>{state}
              </span>
            </div>;
          })}
        </div>
        <div className="cd-modules">
          <Module name="Director" meta="decision orchestration" icon={<BrainCircuit/>} state={observedServiceState(['director'])} tone={toneForState(observedServiceState(['director']), 'cyan')}/>
          <Module name="Guardian" meta="security posture" icon={<Shield/>} state={critical ? 'ATTENTION' : observedServiceState(['guardian', 'security'])} tone={toneForState(critical ? 'ATTENTION' : observedServiceState(['guardian', 'security']), 'emerald')}/>
          <Module name="Council" meta="governance" icon={<GitBranch/>} state={observedServiceState(['council'])} tone={toneForState(observedServiceState(['council']), 'cyan')}/>
          <Module name="DFMO" meta="circulation" icon={<Workflow/>} state={observedServiceState(['dfmo', 'circulation'])} tone={toneForState(observedServiceState(['dfmo', 'circulation']), 'emerald')}/>
        </div>
      </div>

      <div className="cd-card cd-command-card">
        <div className="cd-card-head"><div><span className="cd-label">GOVERNANCE GATE</span><h3>Authorized actions</h3></div><Shield className="w-4 h-4 text-emerald-400"/></div>
        <div className="cd-gate"><div className="cd-gate-icon"><Shield/></div><div><b>POLICY FIRST</b><span>AI proposes · policy decides · gateway executes</span></div></div>
        <button className="cd-action" onClick={() => setCommandPaletteOpen(true)}><Terminal/><span><b>Open command palette</b><small>Inspect available governed commands</small></span><span>→</span></button>
        <button className="cd-action" onClick={() => setCommandPaletteOpen(true)}><Zap/><span><b>Inspect available actions</b><small>Review the commands exposed to this session</small></span><span>→</span></button>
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
