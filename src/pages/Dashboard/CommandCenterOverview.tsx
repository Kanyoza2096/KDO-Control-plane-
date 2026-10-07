import type { ReactNode } from 'react';
import { Activity, AlertTriangle, BrainCircuit, Command, Gauge, Radio, ShieldCheck, Workflow, Zap } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { deriveTelemetryLink, formatAge, normalizeHealth } from '../../lib/observability';
import { OnboardingChecklist } from '../../components/system/OnboardingChecklist';

function Signal({ active, tone = 'cyan' }: { active: boolean; tone?: 'cyan' | 'emerald' | 'amber' | 'rose' }) {
  const dot = { cyan: 'bg-cyan-300', emerald: 'bg-emerald-300', amber: 'bg-amber-300', rose: 'bg-rose-300' }[tone];
  return <span className="relative flex h-2.5 w-2.5"><span className={cn('absolute inset-0 rounded-full', active && 'animate-ping opacity-50', dot)} /><span className={cn('relative h-2.5 w-2.5 rounded-full', dot, !active && 'opacity-30')} /></span>;
}

function Rail({ label, value, icon, tone = 'cyan', muted = false }: { label: string; value: string; icon: ReactNode; tone?: 'cyan' | 'emerald' | 'amber' | 'rose'; muted?: boolean }) {
  return (
    <div className={cn('cc-rail', muted && 'opacity-70')}>
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-500 font-mono">{icon}{label}</div>
      <div className="mt-2 flex items-center gap-2 font-mono text-sm font-semibold text-slate-100"><Signal active={!muted} tone={tone} />{value}</div>
    </div>
  );
}

export function CommandCenterOverview() {
  const status = useStore((s) => s.systemStatus);
  const live = useStore((s) => s.isUsingLiveBackendData);
  const ws = useStore((s) => s.wsConnected);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const workflows = useStore((s) => s.workflows);
  const incidents = useStore((s) => s.incidents);
  const stats = useStore((s) => s.stats);
  const resources = useStore((s) => s.systemResources);
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);

  const link = deriveTelemetryLink({ isConnected: Boolean(ws ?? live), isUsingLiveBackendData: live, lastSyncAt });
  const health = normalizeHealth(status === 'operational' ? 'healthy' : status);
  const active = workflows.filter((w) => w.status === 'running').length;
  const openCritical = incidents.filter((i) => i.severity === 'critical' && i.status !== 'resolved').length;
  const cpu = resources?.cpu_percent;
  const memory = resources?.memory_percent;
  const sync = lastSyncAt ? formatAge(lastSyncAt) : 'never';

  return (
    <section className="cc-shell" aria-label="Command center overview">
      <div className="cc-grid-bg" />
      <div className="relative">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="cc-eyebrow"><span className="cc-eyebrow-mark" />KDO // COMMAND CENTER</span>
              <span className="cc-live-chip">{link === 'live' ? 'AUTHORITATIVE FEED' : 'NO LIVE FEED'}</span>
            </div>
            <h2 className="cc-title">Operational Command Surface</h2>
            <p className="cc-subtitle">A high-density owner cockpit for system posture, governed actions and backend-observed state.</p>
          </div>
          <button type="button" onClick={() => setCommandPaletteOpen(true)} className="cc-command-btn">
            <Command className="w-4 h-4" /> OPEN COMMAND PALETTE <kbd>⌘K</kbd>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-px mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06]">
          <Rail label="System posture" value={health === 'unknown' ? 'UNKNOWN' : String(health).toUpperCase()} icon={<Gauge className="w-3.5 h-3.5" />} tone={health === 'healthy' ? 'emerald' : health === 'critical' || health === 'unhealthy' ? 'rose' : 'amber'} muted={health === 'unknown'} />
          <Rail label="Realtime bus" value={ws ? 'CONNECTED' : 'DISCONNECTED'} icon={<Radio className="w-3.5 h-3.5" />} tone={ws ? 'emerald' : 'amber'} muted={!ws} />
          <Rail label="Telemetry" value={live ? `LIVE · ${sync}` : 'UNAVAILABLE'} icon={<Activity className="w-3.5 h-3.5" />} tone={live ? 'cyan' : 'amber'} muted={!live} />
          <Rail label="Workflows" value={workflows.length ? `${active} ACTIVE` : '—'} icon={<Workflow className="w-3.5 h-3.5" />} tone={active ? 'cyan' : 'amber'} muted={!workflows.length} />
          <Rail label="Guardian" value={openCritical ? `${openCritical} CRITICAL` : live ? 'NO CRITICAL' : 'UNKNOWN'} icon={<ShieldCheck className="w-3.5 h-3.5" />} tone={openCritical ? 'rose' : 'emerald'} muted={!live && !openCritical} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_.8fr] gap-4 mt-4">
          <div className="cc-panel">
            <div className="flex items-center justify-between mb-4">
              <div><div className="cc-panel-kicker">SYSTEM POSTURE</div><div className="cc-panel-title">Authoritative signals</div></div>
              <span className="cc-source">SOURCE: {live ? 'BACKEND' : 'NONE'}</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="cc-metric"><span>CPU</span><strong>{typeof cpu === 'number' ? `${cpu.toFixed(1)}%` : '—'}</strong><small>{live ? 'observed' : 'awaiting telemetry'}</small></div>
              <div className="cc-metric"><span>MEMORY</span><strong>{typeof memory === 'number' ? `${memory.toFixed(1)}%` : '—'}</strong><small>{live ? 'observed' : 'awaiting telemetry'}</small></div>
              <div className="cc-metric"><span>API EVENTS</span><strong>{typeof stats?.apiCalls === 'number' ? stats.apiCalls.toLocaleString() : '—'}</strong><small>today</small></div>
              <div className="cc-metric"><span>ACTIVE FLOW</span><strong>{workflows.length ? active : '—'}</strong><small>{workflows.length ? 'workflows' : 'not reported'}</small></div>
            </div>
          </div>

          <div className="cc-panel cc-panel-command">
            <div className="cc-panel-kicker">GOVERNANCE</div>
            <div className="cc-panel-title">Command discipline</div>
            <div className="mt-4 space-y-3">
              <div className="cc-check"><ShieldCheck className="w-4 h-4 text-emerald-300" /><span>RBAC + scoped credentials</span><b>ENFORCED</b></div>
              <div className="cc-check"><BrainCircuit className="w-4 h-4 text-cyan-300" /><span>AI proposes, policy decides</span><b>ENFORCED</b></div>
              <div className="cc-check"><Zap className="w-4 h-4 text-amber-300" /><span>Dangerous actions are gated</span><b>GOVERNED</b></div>
            </div>
          </div>
        </div>

        {openCritical > 0 && (
          <div className="cc-alert mt-4"><AlertTriangle className="w-4 h-4" /><div><b>Guardian attention required</b><span>{openCritical} critical incident{openCritical === 1 ? '' : 's'} reported by the backend.</span></div></div>
        )}
      </div>
    
      <div className="mt-4">
        <OnboardingChecklist />
      </div>
</section>
  );
}
