import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, Bot, Brain, CheckCircle2, Cpu, Eye,
  Layers, Network, RefreshCw, Shield, Sparkles, Target, Unplug,
  Wand2, XCircle, Zap,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { api } from '../../lib/apiClient';
import { cn } from '../../lib/utils';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

/* ─── Helpers ─── */
function val(v: unknown) { return v === null || v === undefined || v === '' ? '—' : String(v); }

type AgentState = 'ACTIVE' | 'IDLE' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';

const STATE_CONFIG: Record<AgentState, { color: string; bg: string; border: string }> = {
  ACTIVE:   { color: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  IDLE:     { color: 'text-cyan-300',    bg: 'bg-cyan-500/10',    border: 'border-cyan-500/20' },
  DEGRADED: { color: 'text-amber-300',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20' },
  OFFLINE:  { color: 'text-rose-300',    bg: 'bg-rose-500/10',    border: 'border-rose-500/20' },
  UNKNOWN:  { color: 'text-slate-400',   bg: 'bg-slate-500/10',   border: 'border-slate-500/20' },
};

function deriveAgentState(agent: any): AgentState {
  const s = String(agent?.status ?? agent?.state ?? 'unknown').toUpperCase();
  if (s === 'ACTIVE' || s === 'RUNNING' || s === 'ONLINE') return 'ACTIVE';
  if (s === 'IDLE' || s === 'STANDBY') return 'IDLE';
  if (s === 'DEGRADED' || s === 'WARNING') return 'DEGRADED';
  if (s === 'OFFLINE' || s === 'STOPPED' || s === 'ERROR') return 'OFFLINE';
  return 'UNKNOWN';
}

/* ─── Agent Card ─── */
function AgentCard({ agent, index }: { agent: any; index: number }) {
  const state = deriveAgentState(agent);
  const cfg = STATE_CONFIG[state];
  const name = val(agent?.name ?? agent?.id ?? agent?.model);
  const role = val(agent?.role ?? agent?.type ?? agent?.capability);
  const model = val(agent?.base_model ?? agent?.model ?? agent?.provider);

  return (
    <Card variant="glass" hover className={cn('relative overflow-hidden group', 'border', cfg.border, `animate-fade-in-up stagger-${Math.min(index + 1, 5)}`)}>
      {/* Top accent */}
      <div className={cn(
        'absolute top-0 left-0 right-0 h-[2px]',
        state === 'ACTIVE' ? 'bg-gradient-to-r from-transparent via-emerald-400 to-transparent' :
        state === 'IDLE' ? 'bg-gradient-to-r from-transparent via-cyan-400 to-transparent' :
        state === 'DEGRADED' ? 'bg-gradient-to-r from-transparent via-amber-400 to-transparent' :
        'bg-gradient-to-r from-transparent via-slate-500 to-transparent',
        'opacity-50 group-hover:opacity-100 transition-opacity'
      )} />

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cn('p-2.5 rounded-xl border', cfg.border, cfg.bg, 'transition-transform group-hover:scale-110')}>
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">{name}</div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mt-0.5">{role}</div>
          </div>
        </div>
        <Badge variant={state === 'ACTIVE' ? 'success' : state === 'OFFLINE' ? 'error' : 'outline'} size="sm" liveDot={state === 'ACTIVE'}>
          {state}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-white/[.02] border border-white/[.04] px-2 py-1.5">
          <div className="text-[8px] font-mono uppercase tracking-[.15em] text-slate-600">MODEL</div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5 truncate">{model}</div>
        </div>
        <div className="rounded-lg bg-white/[.02] border border-white/[.04] px-2 py-1.5">
          <div className="text-[8px] font-mono uppercase tracking-[.15em] text-slate-600">TOKENS</div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">{agent?.tokens_used ? Number(agent.tokens_used).toLocaleString() : '—'}</div>
        </div>
      </div>

      {agent?.system_prompt && (
        <div className="mt-3 rounded-lg bg-white/[.01] border border-white/[.03] p-2 text-[10px] font-mono text-slate-500 truncate" title={agent.system_prompt}>
          <Wand2 className="h-3 w-3 inline mr-1 text-violet-400" />
          {agent.system_prompt.slice(0, 80)}{agent.system_prompt.length > 80 ? '…' : ''}
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-widest text-slate-600">
        <Shield className="h-3 w-3" />
        Intelligence evidence · no execution authority
      </div>
    </Card>
  );
}

/* ─── Capability Matrix ─── */
function CapabilityMatrix({ capabilities }: { capabilities: any[] }) {
  if (!capabilities.length) return null;

  return (
    <Card variant="glass">
      <div className="flex items-center gap-2 mb-4">
        <Target className="h-5 w-5 text-amber-300" />
        <span className="text-[10px] font-mono uppercase tracking-[.18em] text-amber-300">CAPABILITY MATRIX</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {capabilities.map((cap: any, i: number) => {
          const name = typeof cap === 'string' ? cap : val(cap?.name ?? cap?.id);
          const enabled = typeof cap === 'object' ? cap?.enabled !== false : true;
          return (
            <div key={i} className={cn(
              'rounded-lg border px-3 py-2 text-[10px] font-mono transition-all',
              enabled ? 'border-emerald-500/15 bg-emerald-500/[.04] text-emerald-300' : 'border-white/[.05] bg-white/[.01] text-slate-500'
            )}>
              <div className="flex items-center gap-1.5">
                {enabled ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                <span className="truncate">{name}</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ─── Main Page ─── */
export function FleetIntelligencePage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const [sourceAvailability, setSourceAvailability] = useState({ profiles: false, aiConfig: false, capabilities: false });
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [aiConfig, setAiConfig] = useState<any>(null);
  const [capabilities, setCapabilities] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setError('Select a workspace before loading AI fleet evidence.');
      setLoadErrors(['workspace context']);
      return;
    }

    setLoading(true);
    const results = await Promise.allSettled([api.getAIProfiles(), api.getAIConfig(), api.getCapabilities()]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const errors: string[] = [];
    const valid = (value: any) => value && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string';
    const profilePayload = results[0].status === 'fulfilled' ? results[0].value : null;
    const profileRows = Array.isArray(profilePayload) ? profilePayload : profilePayload?.profiles ?? profilePayload?.agents ?? profilePayload?.items ?? profilePayload?.data ?? null;
    if (results[0].status === 'fulfilled' && valid(profilePayload) && Array.isArray(profileRows)) {
      setProfiles(profileRows);
      setSourceAvailability((previous) => ({ ...previous, profiles: true }));
    } else errors.push('AI profile roster');

    const configPayload = results[1].status === 'fulfilled' ? results[1].value : null;
    if (results[1].status === 'fulfilled' && valid(configPayload)) {
      setAiConfig(configPayload);
      setSourceAvailability((previous) => ({ ...previous, aiConfig: true }));
    } else errors.push('AI runtime configuration');

    const capabilityPayload = results[2].status === 'fulfilled' ? results[2].value : null;
    const capabilityRows = Array.isArray(capabilityPayload) ? capabilityPayload : (capabilityPayload as any)?.capabilities ?? (capabilityPayload as any)?.items ?? (capabilityPayload as any)?.data ?? null;
    if (results[2].status === 'fulfilled' && valid(capabilityPayload) && Array.isArray(capabilityRows)) {
      setCapabilities(capabilityRows);
      setSourceAvailability((previous) => ({ ...previous, capabilities: true }));
    } else errors.push('capability registry');

    const readAt = new Date().toISOString();
    setLoadErrors(errors);
    setError(errors.length === results.length ? 'No AI fleet evidence is currently available. The page retains the last successful workspace snapshot.' : null);
    if (errors.length === 0) {
      setLastCompleteRead(readAt);
      setLastPartialRead(undefined);
    } else {
      setLastPartialRead(readAt);
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setProfiles([]);
    setAiConfig(null);
    setCapabilities([]);
    setSourceAvailability({ profiles: false, aiConfig: false, capabilities: false });
    setLoadErrors([]);
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    setError(null);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const activeCount = profiles.filter(a => deriveAgentState(a) === 'ACTIVE').length;
  const idleCount = profiles.filter(a => deriveAgentState(a) === 'IDLE').length;
  const offlineCount = profiles.filter(a => deriveAgentState(a) === 'OFFLINE').length;

  const filtered = useMemo(() => {
    if (!filter) return profiles;
    const q = filter.toLowerCase();
    return profiles.filter((a: any) => {
      const name = String(a?.name ?? a?.id ?? '').toLowerCase();
      const role = String(a?.role ?? a?.type ?? '').toLowerCase();
      return name.includes(q) || role.includes(q);
    });
  }, [profiles, filter]);

  return (
    <PageContainer>
      <div className="space-y-6 pb-8">
        {/* Hero */}
        <header className="relative rounded-[2rem] border border-violet-400/10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/[.04] via-transparent to-cyan-500/[.03]" />
          <div className="absolute top-0 left-1/2 w-96 h-96 -translate-x-1/2 -translate-y-1/2 bg-violet-500/[.04] rounded-full blur-3xl" />

          <div className="relative p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-violet-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.8)]" />
                  KDO / INTELLIGENCE / FLEET COMMAND
                </div>
                <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight" style={{ letterSpacing: '-0.03em' }}>
                  AI Fleet Intelligence
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                  Observe deployed AI agents, adapter capabilities, model configurations, and intelligence fleet readiness.
                  All execution authority flows through KCPG governance — this surface shows evidence only.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => void load()} leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />}>
                  Refresh
                </Button>
              </div>
            </div>
          </div>
        </header>

        {error && (
          <div className="rounded-xl border border-rose-400/20 bg-rose-500/[.05] p-4 text-xs text-rose-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />{error}
          </div>
        )}

        {/* KPI Strip */}
        <BentoGrid className="grid-cols-1 grid-cols-2 sm:grid-cols-4 md:auto-rows-[130px]" aria-label="AI fleet overview">
          <BentoItem span="stat"><StatCard label="Fleet Size" value={sourceAvailability.profiles ? profiles.length : 'UNKNOWN'} icon={<Bot className="h-5 w-5" />} glow="purple" subtext="deployed agents" /></BentoItem>
          <BentoItem span="stat"><StatCard label="Active" value={sourceAvailability.profiles ? activeCount : 'UNKNOWN'} icon={<Sparkles className="h-5 w-5" />} glow="emerald" subtext="operational" live={activeCount > 0} /></BentoItem>
          <BentoItem span="stat"><StatCard label="Idle" value={sourceAvailability.profiles ? idleCount : 'UNKNOWN'} icon={<Eye className="h-5 w-5" />} subtext="standby" /></BentoItem>
          <BentoItem span="stat"><StatCard label="Offline" value={sourceAvailability.profiles ? offlineCount : 'UNKNOWN'} icon={<Unplug className="h-5 w-5" />} glow={offlineCount > 0 ? 'rose' : 'none'} subtext="unavailable" /></BentoItem>
        </BentoGrid>

        {loadErrors.length > 0 && <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">Partial fleet refresh. Unavailable sources: {loadErrors.join(', ')}. Last-known workspace data is retained and may be stale.{lastCompleteRead && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</span>}{lastPartialRead && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialRead).toLocaleString()}</span>}</div>}

        {/* Search */}
        <div className="relative">
          <Brain className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            value={filter}
            onChange={e => setFilter(e.target.value)}
            placeholder="Search agents by name, role, or model…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[.02] border border-white/[.06] text-sm text-slate-200 placeholder-slate-600 font-mono focus:outline-none focus:border-violet-500/30 focus:ring-1 focus:ring-violet-500/20 transition-all"
          />
        </div>

        {/* Agent Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Agent Fleet</h2>
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">{filtered.length} agents</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.length ? filtered.map((agent: any, i: number) => (
              <AgentCard key={agent?.id ?? i} agent={agent} index={i} />
            )) : (
              <Card variant="glass" className="sm:col-span-2 xl:col-span-3">
                <div className="text-center py-8">
                  <Bot className="h-8 w-8 text-slate-600 mx-auto mb-3" />
                  <div className="text-sm text-slate-400">{filter ? 'No agents match your search.' : 'No AI agents reported by the backend.'}</div>
                </div>
              </Card>
            )}
          </div>
        </section>

        {/* AI Config Panel */}
        {aiConfig && (
          <Card variant="glass" className="border-cyan-500/10">
            <div className="flex items-center gap-2 mb-4">
              <Cpu className="h-5 w-5 text-cyan-300" />
              <span className="text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300">AI RUNTIME CONFIGURATION</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-white/[.02] border border-white/[.04] px-3 py-2">
                <div className="text-[8px] font-mono uppercase tracking-[.15em] text-slate-600">PROVIDER</div>
                <div className="text-xs font-mono text-slate-300 mt-0.5">{val(aiConfig?.provider ?? aiConfig?.config?.provider)}</div>
              </div>
              <div className="rounded-lg bg-white/[.02] border border-white/[.04] px-3 py-2">
                <div className="text-[8px] font-mono uppercase tracking-[.15em] text-slate-600">MODEL</div>
                <div className="text-xs font-mono text-slate-300 mt-0.5">{val(aiConfig?.model ?? aiConfig?.config?.model)}</div>
              </div>
              <div className="rounded-lg bg-white/[.02] border border-white/[.04] px-3 py-2">
                <div className="text-[8px] font-mono uppercase tracking-[.15em] text-slate-600">AUTHORITY</div>
                <div className="text-xs font-mono text-slate-300 mt-0.5">NONE — EVIDENCE</div>
              </div>
            </div>
          </Card>
        )}

        {/* Capability Matrix */}
        <CapabilityMatrix capabilities={capabilities} />

        {/* Footer */}
        <footer className="flex flex-wrap gap-4 pt-2 text-[9px] font-mono uppercase tracking-widest text-slate-600">
          <span className="inline-flex items-center gap-1.5"><Shield className="h-3 w-3" /> Intelligence ≠ authority</span>
          <span className="inline-flex items-center gap-1.5"><Zap className="h-3 w-3" /> All mutations through KCPG</span>
          <span className="inline-flex items-center gap-1.5"><Activity className="h-3 w-3" /> Backend-observed only</span>
        </footer>
      </div>
    </PageContainer>
  );
}
