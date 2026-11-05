import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { Radio, RefreshCw } from 'lucide-react';
import { formatAge } from '../../lib/observability';

type HeaderPosture = 'healthy' | 'degraded' | 'critical' | 'unknown' | 'idle';

type Props = {
  /**
   * Overall posture, derived from the page's evidence.
   * If not passed, the header falls back to transport state only.
   * When passed, the header and the page can never disagree.
   */
  posture?: HeaderPosture;
  version?: string | null;
  uptimeHours?: number | null;
  /** When the evidence behind `posture` was last observed. */
  observedAt?: number | null;
  /** What "fresh" means for this page, in milliseconds. */
  freshnessBudgetMs?: number;
};

function postureToBadgeVariant(p: HeaderPosture): 'success' | 'warning' | 'danger' | 'default' {
  switch (p) {
    case 'healthy': return 'success';
    case 'degraded': return 'warning';
    case 'critical': return 'danger';
    case 'idle': return 'default';
    default: return 'default';
  }
}

function postureToLabel(p: HeaderPosture): string {
  switch (p) {
    case 'healthy': return 'HEALTHY';
    case 'degraded': return 'DEGRADED';
    case 'critical': return 'CRITICAL';
    case 'idle': return 'IDLE';
    default: return 'UNKNOWN';
  }
}

export function DirectorHeader({
  posture,
  version,
  uptimeHours,
  observedAt,
  freshnessBudgetMs = 60_000,
}: Props = {}) {
  const showToast = useStore((s) => s.showToast);
  const setSubsystems = useStore((s) => s.setSubsystems);
  const setSelectedSubsystem = useStore((s) => s.setSelectedSubsystem);
  const subsystems = useStore((s) => s.subsystems);

  // ── Posture: prefer the derived value passed in.
  // If not provided, fall back to UNKNOWN — never claim LIVE from transport alone.
  const effectivePosture: HeaderPosture = posture ?? 'unknown';

  // Age of the evidence behind the posture, not age of last sync.
  const evidenceAgeMs =
    observedAt != null ? Date.now() - observedAt : null;
  const evidenceStale =
    evidenceAgeMs != null && evidenceAgeMs > freshnessBudgetMs;

  const badgeVariant = postureToBadgeVariant(effectivePosture);
  const badgeLabel = postureToLabel(effectivePosture);
  const badgeSuffix =
    evidenceAgeMs != null && effectivePosture !== 'unknown'
      ? ` · ${formatAge(new Date(observedAt!).toISOString())}${evidenceStale ? ' · STALE' : ''}`
      : '';

  const handleRefresh = async () => {
    try {
      const [status, tasks, briefing] = await Promise.allSettled([
        api.getDirectorStatus(),
        api.getDirectorTasks(),
        api.getDirectorBriefing(),
      ]);

      let updatedSubsystemCount = 0;

      if (status.status === 'fulfilled' && status.value) {
        const nodes =
          (status.value as any)?.subsystems ||
          (status.value as any)?.nodes ||
          (status.value as any)?.components ||
          [];
        const normalizedNodes = Array.isArray(nodes)
          ? nodes.filter((n: any) => n && (n.id != null || n.subsystem_id != null || (typeof n.name === 'string' && n.name.trim())))
          : [];
        if (normalizedNodes.length) {
          setSubsystems(
            normalizedNodes.map((n: any) => ({
              id: String(n.id ?? n.subsystem_id ?? n.name),
              name: String(n.name ?? n.id ?? n.subsystem_id),
              code: String(n.code ?? n.kind ?? n.type ?? 'UNKNOWN'),
              orbitRadius: typeof n.orbitRadius === 'number' ? n.orbitRadius : null,
              speed: typeof n.speed === 'number' ? n.speed : null,
              status: (n.status ?? 'unknown') as any,
              loadPercentage:
                typeof n.loadPercentage === 'number'
                  ? n.loadPercentage
                  : typeof n.load === 'number'
                    ? n.load
                    : null,
              temperatureC:
                typeof n.temperatureC === 'number'
                  ? n.temperatureC
                  : typeof n.temp === 'number'
                    ? n.temp
                    : null,
              connections:
                typeof n.connections === 'number' ? n.connections : null,
              health: typeof n.health === 'number' ? n.health : null,
              latencyMs:
                typeof n.latencyMs === 'number'
                  ? n.latencyMs
                  : typeof n.latency_ms === 'number'
                    ? n.latency_ms
                    : null,
            }))
          );
          updatedSubsystemCount = normalizedNodes.length;
        } else {
          setSubsystems([]);
          setSelectedSubsystem(null);
        }
      } else {
        setSubsystems([]);
        setSelectedSubsystem(null);
      }

      const taskPayload = tasks.status === 'fulfilled' ? tasks.value : null;
      const taskCollection = Array.isArray(taskPayload)
        ? taskPayload
        : (taskPayload as any)?.tasks ?? (taskPayload as any)?.items;
      const taskCount = Array.isArray(taskCollection) ? taskCollection.length : null;
      const failures = [status, tasks, briefing].filter((result) => result.status === 'rejected').length;
      const unavailable = [
        status.status === 'fulfilled' ? null : 'status',
        tasks.status === 'fulfilled' && taskCount !== null ? null : 'tasks',
        briefing.status === 'fulfilled' ? null : 'briefing',
      ].filter(Boolean);

      // A failed request is not an observed zero. Report partial evidence explicitly.
      showToast(
        failures === 0 && taskCount !== null
          ? `Director refreshed — ${updatedSubsystemCount} subsystems reported · ${taskCount} tasks · briefing ok`
          : `Director refresh partial — ${updatedSubsystemCount} subsystems reported · tasks ${taskCount === null ? 'UNKNOWN' : taskCount} · unavailable: ${unavailable.join(', ') || 'task payload shape'}`
      );
    } catch (err: any) {
      showToast(`Director refresh FAILED: ${err?.message || 'error'}`);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Radio className="w-6 h-6 text-cyan-400" />
            DIRECTOR
          </h1>
          <Badge variant={badgeVariant} liveDot={effectivePosture === 'healthy'}>
            {badgeLabel}
            {badgeSuffix}
          </Badge>
          <Badge variant="cyan" size="sm">
            {subsystems.length ? `${subsystems.length} subsystems` : '— subsystems'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Executive brain — status, tasks, briefing from backend{version ? ` · ${version}` : ''}{typeof uptimeHours === 'number' ? ` · ${uptimeHours.toFixed(1)}h uptime` : ''}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="cyber"
          size="sm"
          onClick={handleRefresh}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Refresh Director
        </Button>
      </div>
    </div>
  );
}
