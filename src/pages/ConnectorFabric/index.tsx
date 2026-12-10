import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowUpRight, Bot, CheckCircle2, Cloud,
  GitBranch, Globe, Layers, Link2, MessageSquare, Monitor, RefreshCw,
  Send, Shield, ShieldCheck, Unplug, Wifi, WifiOff, XCircle, Zap,
  Facebook, Github, Instagram, Linkedin, Twitter,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { ResourceShell, type ResourceTab } from '../../components/control-plane/ResourceShell';
import { ResourceSection } from '../../components/control-plane/ResourceSection';
import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { api } from '../../lib/apiClient';
import { cn } from '../../lib/utils';
import { useStore } from '../../store/useStore';

/* ─── Helpers ─── */
function val(v: unknown) { return v === null || v === undefined || v === '' ? 'UNKNOWN' : String(v); }

type ConnectorStatus = 'HEALTHY' | 'UNHEALTHY' | 'DEGRADED' | 'UNKNOWN';

function deriveStatus(r: any): ConnectorStatus {
  if (r?.healthy === true) return 'HEALTHY';
  if (r?.healthy === false) return 'UNHEALTHY';
  if (r?.degraded === true) return 'DEGRADED';
  const raw = String(r?.status ?? r?.health ?? '').trim().toUpperCase();
  if (raw === 'HEALTHY' || raw === 'OK' || raw === 'UP') return 'HEALTHY';
  if (raw === 'UNHEALTHY' || raw === 'DOWN' || raw === 'FAILED') return 'UNHEALTHY';
  if (raw === 'DEGRADED') return 'DEGRADED';
  return 'UNKNOWN';
}

const STATUS_CONFIG: Record<ConnectorStatus, { color: string; bg: string; border: string; icon: typeof CheckCircle2 }> = {
  HEALTHY: { color: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: CheckCircle2 },
  UNHEALTHY: { color: 'text-rose-300', bg: 'bg-rose-500/10', border: 'border-rose-500/20', icon: XCircle },
  DEGRADED: { color: 'text-amber-300', bg: 'bg-amber-500/10', border: 'border-amber-500/20', icon: AlertTriangle },
  UNKNOWN: { color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/20', icon: Unplug },
};

const PLATFORM_ICONS: Record<string, typeof Globe> = {
  facebook: Facebook, github: Github, instagram: Instagram,
  linkedin: Linkedin, twitter: Twitter, x: Twitter,
  telegram: Send, whatsapp: MessageSquare,
};

function PlatformIcon({ platform }: { platform: string }) {
  const Icon = PLATFORM_ICONS[platform.toLowerCase()] || Globe;
  return <Icon className="h-5 w-5" />;
}

/* ─── Connector Card ─── */
function ConnectorCard({ connector, health, onInspect }: {
  connector: any; health: any; onInspect: (key: string) => void;
}) {
  const key = String(connector?.platform ?? connector?.name ?? connector?.id ?? connector);
  const status = deriveStatus(health);
  const cfg = STATUS_CONFIG[status];
  const StatusIcon = cfg.icon;

  return (
    <Card
      variant="glass"
      hover
      onClick={() => onInspect(key)}
      className={cn(
        'relative overflow-hidden group cursor-pointer',
        'border', cfg.border
      )}
    >
      {/* Glow accent */}
      <div className={cn(
        'absolute top-0 left-0 right-0 h-[2px]',
        status === 'HEALTHY' ? 'bg-gradient-to-r from-transparent via-emerald-400 to-transparent' :
        status === 'UNHEALTHY' ? 'bg-gradient-to-r from-transparent via-rose-400 to-transparent' :
        status === 'DEGRADED' ? 'bg-gradient-to-r from-transparent via-amber-400 to-transparent' :
        'bg-gradient-to-r from-transparent via-slate-500 to-transparent',
        'opacity-60 group-hover:opacity-100 transition-opacity'
      )} />

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cn('p-2.5 rounded-xl border', cfg.border, cfg.bg, 'transition-all group-hover:scale-110')}>
            <PlatformIcon platform={key} />
          </div>
          <div>
            <div className="text-sm font-semibold text-white capitalize">{key}</div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mt-0.5">
              {connector?.type ?? 'social'} connector
            </div>
          </div>
        </div>
        <Badge
          variant={status === 'HEALTHY' ? 'success' : status === 'UNHEALTHY' ? 'error' : 'outline'}
          size="sm"
          liveDot={status === 'HEALTHY'}
        >
          <StatusIcon className="h-3 w-3 mr-1" />
          {status}
        </Badge>
      </div>

      {/* Stats row */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <MiniStat label="MODE" value={val(health?.mode)} />
        <MiniStat label="ACCOUNTS" value={health?.accounts_configured ?? '—'} />
        <MiniStat label="LATENCY" value={health?.latency_ms ? `${health.latency_ms}ms` : '—'} />
      </div>

      {/* Evidence bar */}
      <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
        <span className="text-[9px] font-mono uppercase tracking-widest text-slate-600">
          <Shield className="h-3 w-3 inline mr-1" />
          Evidence only · no execution authority
        </span>
        <ArrowUpRight className="h-3.5 w-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
      </div>
    </Card>
  );
}

function MiniStat({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="rounded-lg bg-white/[.02] border border-white/[.04] px-2 py-1.5 text-center">
      <div className="text-[8px] font-mono uppercase tracking-[.15em] text-slate-600">{label}</div>
      <div className="text-[11px] font-mono text-slate-300 mt-0.5 truncate">{val(value)}</div>
    </div>
  );
}

/* ─── Fabric Read Model Panel ─── */
function FabricReadModelPanel({ data }: { data: any }) {
  if (!data) return null;
  const providersExposed = Array.isArray(data?.providers);
  const adaptersExposed = Array.isArray(data?.adapters);
  const contractsExposed = Array.isArray(data?.contracts);
  const providers = providersExposed ? data.providers : [];
  const adapters = adaptersExposed ? data.adapters : [];
  const contracts = contractsExposed ? data.contracts : [];

  return (
    <Card variant="glass" className="col-span-full">
      <div className="flex items-center gap-2 mb-4">
        <Layers className="h-5 w-5 text-violet-300" />
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[.18em] text-violet-300">CONNECTOR FABRIC READ MODEL</span>
          <p className="text-xs text-slate-500 mt-0.5">Source: <code className="text-violet-300/80">/connectors/fabric</code></p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <FabricColumn title="Providers" count={providers.length} items={providers} color="cyan" exposed={providersExposed} />
        <FabricColumn title="Adapters" count={adapters.length} items={adapters} color="emerald" exposed={adaptersExposed} />
        <FabricColumn title="Contracts" count={contracts.length} items={contracts} color="amber" exposed={contractsExposed} />
      </div>
    </Card>
  );
}

function FabricColumn({ title, count, items, color, exposed }: { title: string; count: number; items: any[]; color: string; exposed: boolean }) {
  const colorMap: Record<string, string> = {
    cyan: 'text-cyan-300 border-cyan-500/20',
    emerald: 'text-emerald-300 border-emerald-500/20',
    amber: 'text-amber-300 border-amber-500/20',
  };

  return (
    <div className={cn('rounded-xl border p-3', colorMap[color] || 'border-white/10')}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-mono uppercase tracking-widest">{title}</span>
        <Badge variant="outline" size="sm">{exposed ? count : 'NOT EXPOSED'}</Badge>
      </div>
      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        {items.length ? items.map((item: any, i: number) => (
          <div key={i} className="rounded-lg bg-white/[.02] border border-white/[.04] px-2.5 py-1.5 text-[10px] font-mono text-slate-400 truncate">
            {typeof item === 'string' ? item : val(item?.name ?? item?.id ?? item?.key)}
          </div>
        )) : (
          <div className="text-[10px] text-slate-600 italic">{exposed ? 'No records returned' : 'Collection not exposed by contract'}</div>
        )}
      </div>
    </div>
  );
}

/* ─── Evidence Coverage Panel ─── */
function EvidenceCoveragePanel({ data }: { data: any }) {
  if (!data) return null;
  const stages = ['receipt', 'verification', 'reconciliation', 'outcome'];

  return (
    <Card variant="glass">
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck className="h-5 w-5 text-emerald-300" />
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[.18em] text-emerald-300">EVIDENCE COVERAGE</span>
          <p className="text-xs text-slate-500 mt-0.5">Source: <code className="text-emerald-300/80">/connectors/fabric/evidence-coverage</code></p>
        </div>
      </div>

      <div className="space-y-2">
        {stages.map(stage => {
          const nested = data?.[stage];
          const flat = data?.[`${stage}_covered`];
          const covered = typeof nested === 'boolean' ? nested : typeof nested?.covered === 'boolean' ? nested.covered : typeof flat === 'boolean' ? flat : null;
          return (
            <div key={stage} className="flex items-center justify-between rounded-lg bg-white/[.02] border border-white/[.04] px-3 py-2">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">{stage}</span>
              <Badge variant={covered === true ? 'success' : 'outline'} size="sm">
                {covered === true ? <CheckCircle2 className="h-3 w-3 mr-1" /> : covered === false ? <XCircle className="h-3 w-3 mr-1" /> : <AlertTriangle className="h-3 w-3 mr-1" />}
                {covered === true ? 'COVERED' : covered === false ? 'NOT COVERED' : 'NOT REPORTED'}
              </Badge>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ─── Connector Detail Drawer ─── */
function ConnectorDrawer({ connectorKey, health, onClose }: {
  connectorKey: string; health: any; onClose: () => void;
}) {
  const status = deriveStatus(health);
  const cfg = STATUS_CONFIG[status];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg bg-[#0a0e17] border-l border-white/5 overflow-y-auto animate-fade-in-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn('p-3 rounded-xl border', cfg.border, cfg.bg)}>
                <PlatformIcon platform={connectorKey} />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-white capitalize">{connectorKey}</h2>
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Connector Detail</span>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <MiniStat label="STATUS" value={status} />
            <MiniStat label="MODE" value={val(health?.mode)} />
            <MiniStat label="ACCOUNTS" value={health?.accounts_configured ?? '—'} />
            <MiniStat label="LATENCY" value={health?.latency_ms ? `${health.latency_ms}ms` : '—'} />
          </div>

          <div className="rounded-xl border border-cyan-500/10 bg-cyan-500/[.03] p-4">
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-cyan-300 mt-0.5 shrink-0" />
              <div className="text-xs leading-5 text-slate-400">
                <strong className="text-slate-200">Authority boundary:</strong> This panel shows <em>evidence</em> only.
                Connector activation, certification, and execution authority are governed by KCPG and the Action Kernel.
                Health is informational and does not grant execution rights.
              </div>
            </div>
          </div>

          {health && (
            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-2">HEALTH EVIDENCE</div><StructuredRecord value={health}/>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ─── */
export function ConnectorFabricPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const resourceTabs: ResourceTab[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'providers', label: 'Providers' },
    { id: 'health', label: 'Health' },
    { id: 'capabilities', label: 'Capabilities' },
    { id: 'evidence', label: 'Evidence' },
    { id: 'certification', label: 'Certification' },
  ];
  const [resourceTab, setResourceTab] = useState('overview');
  const [connectors, setConnectors] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [ai, setAi] = useState<any>(null);
  const [fabricModel, setFabricModel] = useState<any>(null);
  const [evidenceCoverage, setEvidenceCoverage] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    setLoading(true);
    const results = await Promise.allSettled([
      api.getSystemConnectors(),
      api.getIntegrationsStatus(),
      api.getAIConfig(),
      api.getConnectorFabricReadModel(),
      api.getConnectorFabricEvidenceCoverage(),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const errors: string[] = [];
    const valid = (value: any) => value != null && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string';
    const [connectorsResult, healthResult, aiResult, modelResult, coverageResult] = results;
    const connectorsValid = connectorsResult.status === 'fulfilled' && valid(connectorsResult.value)
      && (Array.isArray(connectorsResult.value) || Array.isArray(connectorsResult.value?.supported_connectors) || Array.isArray(connectorsResult.value?.connectors));
    const healthValid = healthResult.status === 'fulfilled' && valid(healthResult.value)
      && (Array.isArray(healthResult.value?.integrations) || Array.isArray(healthResult.value));
    const aiValid = aiResult.status === 'fulfilled' && valid(aiResult.value);
    const modelValid = modelResult.status === 'fulfilled' && valid(modelResult.value);
    const coverageValid = coverageResult.status === 'fulfilled' && valid(coverageResult.value);

    if (connectorsValid) setConnectors(connectorsResult.status === 'fulfilled' ? connectorsResult.value : null); else errors.push('connector inventory');
    if (healthValid) setHealth(healthResult.status === 'fulfilled' ? healthResult.value : null); else errors.push('integration health');
    if (aiValid) setAi(aiResult.status === 'fulfilled' ? aiResult.value : null); else errors.push('AI configuration');
    if (modelValid) setFabricModel(modelResult.status === 'fulfilled' ? modelResult.value : null); else errors.push('connector fabric read model');
    if (coverageValid) setEvidenceCoverage(coverageResult.status === 'fulfilled' ? coverageResult.value : null); else errors.push('evidence coverage');

    const readAt = new Date().toISOString();
    setLoadErrors(errors);
    if (errors.length === 0) {
      setLastCompleteRead(readAt);
      setLastPartialRead(undefined);
      setError(null);
    } else {
      setLastPartialRead(readAt);
      setError('Partial connector refresh. Unavailable sources: ' + errors.join(', ') + '. Previously observed evidence is retained for this workspace and may be stale.');
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setConnectors(null);
    setHealth(null);
    setAi(null);
    setFabricModel(null);
    setEvidenceCoverage(null);
    setLoadErrors([]);
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    setError(null);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const rows = Array.isArray(connectors) ? connectors : Array.isArray(connectors?.supported_connectors) ? connectors.supported_connectors : Array.isArray(connectors?.connectors) ? connectors.connectors : [];
  const integrations = Array.isArray(health) ? health : Array.isArray(health?.integrations) ? health.integrations : [];
  // Inventory and health are different backend populations. Match conservatively by normalized identity;
  // never subtract global health-record counts from inventory counts.
  const healthByPlatform = useMemo(() => new Map(integrations.flatMap((r: any) => {
    const key = String(r?.platform ?? r?.name ?? r?.connector_id ?? r?.id ?? '').trim().toLowerCase();
    return key ? [[key, r] as const] : [];
  })), [integrations]);
  const inventoryHealth = useMemo(() => rows.map((row: any) => {
    const key = String(row?.platform ?? row?.name ?? row?.id ?? row).trim().toLowerCase();
    return { key, observation: healthByPlatform.get(key), status: deriveStatus(healthByPlatform.get(key)) };
  }), [rows, healthByPlatform]);
  const healthyCount = inventoryHealth.filter((r: any) => r.status === 'HEALTHY').length;
  const unhealthyCount = inventoryHealth.filter((r: any) => r.status === 'UNHEALTHY').length;
  const degradedCount = inventoryHealth.filter((r: any) => r.status === 'DEGRADED').length;
  const unknownCount = inventoryHealth.filter((r: any) => r.status === 'UNKNOWN').length;
  const observedHealthCount = inventoryHealth.filter((r: any) => r.observation != null).length;

  const filteredRows = useMemo(() => {
    if (!filter) return rows;
    const q = filter.toLowerCase();
    return rows.filter((r: any) => {
      const key = String(r?.platform ?? r?.name ?? r?.id ?? r).toLowerCase();
      return key.includes(q);
    });
  }, [rows, filter]);

  const bindingCounts = useMemo(() => {
    const counts = { NOT_BOUND: 0, BOUND: 0, CERTIFIED: 0, ACTIVE: 0, UNKNOWN: 0 };
    rows.forEach((row: any) => {
      const raw = String(row?.binding_status ?? row?.bindingStatus ?? row?.lifecycle_status ?? row?.lifecycleStatus ?? '').toUpperCase();
      if (raw in counts) (counts as any)[raw] += 1; else counts.UNKNOWN += 1;
    });
    return counts;
  }, [rows]);

  const resource = { contractStatus: 'backend-bound' as const, 
    kind: 'connector',
    id: 'connector-fabric',
    name: 'Connector Fabric',
    description: 'Canonical provider and adapter surface. Inventory, semantic capability binding, health evidence, receipts, verification and certification are observed here; execution authority remains outside the browser.',
    health: (
      integrations.length === 0 ? 'unknown' :
      unhealthyCount === integrations.length ? 'degraded' :
      integrations.some((r: any) => r?.healthy !== true && r?.healthy !== false) ? 'unknown' :
      'healthy'
    ) as 'healthy'|'degraded'|'unknown',
    certification: (bindingCounts.ACTIVE > 0 ? 'active' : bindingCounts.CERTIFIED > 0 ? 'certified' : bindingCounts.BOUND > 0 ? 'bound' : bindingCounts.NOT_BOUND > 0 ? 'not_bound' : 'unknown') as 'active'|'certified'|'bound'|'not_bound'|'unknown',
    observedAt: fabricModel?.observedAt ?? health?.observedAt ?? undefined,
  };

  return (
    <PageContainer>
      <ResourceShell resource={resource} tabs={resourceTabs} activeTab={resourceTab} onTabChange={setResourceTab} actions={
        <Button variant="outline" size="sm" onClick={() => void load()} leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />}>Refresh</Button>
      }>
      <div className="space-y-6 pb-8">
        {/* Hero */}
        <header className="relative rounded-[2rem] border border-emerald-400/10 overflow-hidden">
          {/* Ambient background */}
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/[.04] via-transparent to-cyan-500/[.03]" />
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/[.03] rounded-full blur-3xl" />

          <div className="relative p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-emerald-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                  KDO / ENTERPRISE / CONNECTOR FABRIC
                </div>
                <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight" style={{ letterSpacing: '-0.03em' }}>
                  Enterprise Connector Fabric
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                  Unified provider inventory, adapter health evidence, and certification status across all external integrations.
                  Registry, certification, and execution authority remain separate governance concerns.
                </p>
              </div>
            </div>
          </div>
        </header>

        {error && (
          <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-4 text-xs text-amber-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}{lastCompleteRead && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</span>}{lastPartialRead && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialRead).toLocaleString()}</span>}</span>
          </div>
        )}

        {/* KPI Strip */}
        <BentoGrid className="grid-cols-2 sm:grid-cols-4 md:auto-rows-[130px]" aria-label="Connector inventory overview">
          <BentoItem span="stat"><StatCard
            label="Total Connectors"
            value={connectors ? rows.length : 'UNKNOWN'}
            icon={<Link2 className="h-5 w-5" />}
            glow="cyan"
            subtext="supported platforms"
          /></BentoItem>
          <BentoItem span="stat"><StatCard
            label="Healthy"
            value={connectors && health ? healthyCount : 'UNKNOWN'}
            icon={<Wifi className="h-5 w-5" />}
            glow="emerald"
            subtext={rows.length ? `${observedHealthCount} inventory items have matched health evidence` : 'inventory unavailable'}
          /></BentoItem>
          <BentoItem span="stat"><StatCard
            label="Unhealthy"
            value={connectors && health ? unhealthyCount : 'UNKNOWN'}
            icon={<WifiOff className="h-5 w-5" />}
            glow={unhealthyCount > 0 ? 'rose' : 'none'}
            subtext="matched unhealthy observations"
          /></BentoItem>
          <BentoItem span="stat"><StatCard
            label="Unknown"
            value={connectors && health ? unknownCount : 'UNKNOWN'}
            icon={<Unplug className="h-5 w-5" />}
            subtext="inventory items without a recognized health signal"
          /></BentoItem>
        </BentoGrid>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard label="Degraded" value={connectors && health ? degradedCount : 'UNKNOWN'} icon={<AlertTriangle className="h-5 w-5" />} glow={degradedCount ? 'amber' : 'none'} subtext="matched degraded observations" />
          <StatCard label="Health records" value={health ? integrations.length : 'UNKNOWN'} icon={<Activity className="h-5 w-5" />} subtext="records returned by integrations status" />
          <StatCard label="Unmatched records" value={connectors && health ? integrations.filter((r: any) => { const key = String(r?.platform ?? r?.name ?? r?.connector_id ?? r?.id ?? '').trim().toLowerCase(); return key && !rows.some((row: any) => String(row?.platform ?? row?.name ?? row?.id ?? row).trim().toLowerCase() === key); }).length : 'UNKNOWN'} icon={<GitBranch className="h-5 w-5" />} subtext="health records not mapped to inventory" />
        </section>

        {/* Search */}
        <div className="relative">
          <Monitor className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            value={filter}
            onChange={e => setFilter(e.target.value)}
            placeholder="Search connectors by platform, adapter, or provider name…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[.02] border border-white/[.06] text-sm text-slate-200 placeholder-slate-600 font-mono focus:outline-none focus:border-cyan-500/30 focus:ring-1 focus:ring-cyan-500/20 transition-all"
          />
        </div>

        {/* Connector Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Connector Inventory</h2>
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
              {filteredRows.length} of {rows.length} connectors
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredRows.length ? filteredRows.map((r: any, i: number) => {
              const key = String(r?.platform ?? r?.name ?? r?.id ?? r);
              return (
                <ConnectorCard
                  key={`${key}-${i}`}
                  connector={r}
                  health={healthByPlatform.get(key.toLowerCase())}
                  onInspect={setInspecting}
                />
              );
            }) : (
              <Card variant="glass" className="sm:col-span-2 xl:col-span-3">
                <div className="text-center py-8">
                  <Unplug className="h-8 w-8 text-slate-600 mx-auto mb-3" />
                  <div className="text-sm text-slate-400">
                    {filter ? 'No connectors match your search.' : 'No connector inventory exposed by the backend.'}
                  </div>
                </div>
              </Card>
            )}
          </div>
        </section>

        <ResourceSection title="Binding lifecycle" eyebrow="CONNECTOR CERTIFICATION" description="Lifecycle state is authoritative only when reported by the backend. The Command Center never promotes a provider from UI state.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {(['NOT_BOUND','BOUND','CERTIFIED','ACTIVE','UNKNOWN'] as const).map((state) => (
              <div key={state} className="rounded-2xl border border-white/8 bg-white/[.02] p-3">
                <div className="text-[9px] font-mono uppercase tracking-[.14em] text-slate-600">{state}</div>
                <div className="mt-2 text-xl font-semibold text-slate-100">{bindingCounts[state]}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-2xl border border-cyan-400/10 bg-cyan-400/[.03] p-3 text-xs leading-5 text-slate-400">
            Promotion path: <span className="font-mono text-cyan-200">NOT_BOUND → BOUND → CERTIFIED → ACTIVE</span>. Missing lifecycle evidence remains UNKNOWN; it is never treated as ACTIVE.
          </div>
        </ResourceSection>

        {/* Fabric Read Model + Evidence Coverage */}
        <section className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <FabricReadModelPanel data={fabricModel} />
          <EvidenceCoveragePanel data={evidenceCoverage} />
        </section>

        {/* AI Provider Section */}
        <Card variant="glass" className="border-violet-500/10">
          <div className="flex items-center gap-2 mb-4">
            <Bot className="h-5 w-5 text-violet-300" />
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[.18em] text-violet-300">AI PROVIDER PORT</span>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <MiniStat label="Provider" value={ai?.provider ?? ai?.config?.provider} />
            <MiniStat label="Model" value={ai?.model ?? ai?.config?.model} />
            <MiniStat label="Authority" value="NONE — EVIDENCE ONLY" />
          </div>
          <div className="mt-4 rounded-xl border border-violet-500/10 bg-violet-500/[.03] p-3 text-xs leading-5 text-slate-500">
            <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5 text-violet-300" />
            AI produces intelligence evidence / AIReceipt. It does not create ActionIntent authority or provider mutation authority.
          </div>
        </Card>

        {/* Authority Boundary */}
        <Card variant="glass">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="h-5 w-5 text-cyan-300" />
            <span className="text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300">AUTHORITY BOUNDARY</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { n: '01', label: 'Provider Inventory', desc: 'Read-only catalog' },
              { n: '02', label: 'Health / Drift', desc: 'Evidence observation' },
              { n: '03', label: 'Certification', desc: 'Registry eligibility' },
              { n: '04', label: 'Action Kernel', desc: 'KCPG governed execution' },
              { n: '05', label: 'Verification', desc: 'Receipt → outcome → reconciliation' },
            ].map(({ n, label, desc }) => (
              <div key={n} className="rounded-xl border border-white/[.06] bg-white/[.02] p-3 group hover:border-cyan-500/20 transition-all">
                <div className="text-[10px] font-mono text-cyan-400 mb-1">{n}</div>
                <div className="text-xs font-semibold text-white">{label}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{desc}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* Footer */}
        <footer className="flex flex-wrap gap-4 pt-2 text-[9px] font-mono uppercase tracking-widest text-slate-600">
          <span className="inline-flex items-center gap-1.5"><Shield className="h-3 w-3" /> Health is evidence, not authority</span>
          <span className="inline-flex items-center gap-1.5"><Zap className="h-3 w-3" /> Execution requires KCPG governance</span>
          <span className="inline-flex items-center gap-1.5"><Activity className="h-3 w-3" /> No synthetic connector status</span>
        </footer>
      </div>

      {/* Detail drawer */}
      {inspecting && (
        <ConnectorDrawer
          connectorKey={inspecting}
          health={healthByPlatform.get(inspecting)}
          onClose={() => setInspecting(null)}
        />
      )}
      </ResourceShell>
    </PageContainer>
  );
}
