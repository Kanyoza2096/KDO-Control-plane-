import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { Radio, RefreshCw } from 'lucide-react';
import { formatAge } from '../../lib/observability';

type HeaderPosture = 'healthy' | 'degraded' | 'critical' | 'unknown' | 'idle';

type Props = {
  /** Overall posture, derived from the page's evidence. */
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

function payloadError(value: any): string | null {
  const payload = value?.data ?? value;
  if (value?.ok === false || payload?.ok === false) return String(value?.message ?? payload?.message ?? value?.error ?? payload?.error ?? 'Backend reported an unsuccessful response');
  if (typeof value?.error === 'string' || typeof payload?.error === 'string') return String(value?.error ?? payload?.error);
  return null;
}

function collection(value: any, keys: string[]): any[] | null {
  const payload = value?.data ?? value;
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    const candidate = payload?.[key] ?? payload?.data?.[key];
    if (Array.isArray(candidate)) return candidate;
  }
  return null;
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

  const effectivePosture: HeaderPosture = posture ?? 'unknown';
  const evidenceAgeMs = observedAt != null ? Date.now() - observedAt : null;
  const evidenceStale = evidenceAgeMs != null && evidenceAgeMs > freshnessBudgetMs;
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

      const statusValue = status.status === 'fulfilled' ? status.value : null;
      const statusRows = statusValue && !payloadError(statusValue)
        ? collection(statusValue, ['subsystems', 'nodes', 'components', 'items'])
        : null;
      let updatedSubsystemCount: number | null = null;

      // Preserve the last known subsystem snapshot when the new response is missing,
      // malformed, or explicitly unsuccessful. Only an observed array may replace it.
      if (statusRows !== null) {
        const normalizedNodes = statusRows.filter((node: any) =>
          node && typeof node === 'object' && !Array.isArray(node) &&
          (node.id != null || node.subsystem_id != null || (typeof node.name === 'string' && node.name.trim()))
        );
        if (normalizedNodes.length !== statusRows.length) {
          updatedSubsystemCount = null;
        } else {
          setSubsystems(normalizedNodes.map((node: any) => ({
            id: String(node.id ?? node.subsystem_id ?? node.name),
            name: String(node.name ?? node.id ?? node.subsystem_id),
            code: String(node.code ?? node.kind ?? node.type ?? 'UNKNOWN'),
            orbitRadius: typeof node.orbitRadius === 'number' ? node.orbitRadius : null,
            speed: typeof node.speed === 'number' ? node.speed : null,
            status: (node.status ?? 'unknown') as any,
            loadPercentage: typeof node.loadPercentage === 'number' ? node.loadPercentage : typeof node.load === 'number' ? node.load : null,
            temperatureC: typeof node.temperatureC === 'number' ? node.temperatureC : typeof node.temp === 'number' ? node.temp : null,
            connections: typeof node.connections === 'number' ? node.connections : null,
            health: typeof node.health === 'number' ? node.health : null,
            latencyMs: typeof node.latencyMs === 'number' ? node.latencyMs : typeof node.latency_ms === 'number' ? node.latency_ms : null,
          })));
          updatedSubsystemCount = normalizedNodes.length;
          if (normalizedNodes.length === 0) setSelectedSubsystem(null);
        }
      }

      const taskValue = tasks.status === 'fulfilled' ? tasks.value : null;
      const taskRows = taskValue && !payloadError(taskValue) ? collection(taskValue, ['tasks', 'items', 'results']) : null;
      const taskCount = taskRows?.length ?? null;
      const briefingOk = briefing.status === 'fulfilled' && !payloadError(briefing.value);
      const unavailable = [
        statusRows === null || updatedSubsystemCount === null ? 'status' : null,
        taskCount === null ? 'tasks' : null,
        !briefingOk ? 'briefing' : null,
      ].filter(Boolean);
      const subsystemLabel = updatedSubsystemCount === null ? 'subsystems UNKNOWN (last known view preserved)' : `${updatedSubsystemCount} subsystems reported`;

      showToast(
        unavailable.length === 0
          ? `Director refreshed — ${subsystemLabel} · ${taskCount} tasks · briefing ok`
          : `Director refresh partial — ${subsystemLabel} · tasks ${taskCount === null ? 'UNKNOWN' : taskCount} · unavailable: ${unavailable.join(', ')}`
      );
    } catch (err: any) {
      showToast(`Director refresh FAILED: ${err?.message || 'error'}`);
    }
  };

  return (
    <div className="flex min-w-0 w-full flex-col gap-3 border-b border-slate-800/80 pb-3 md:flex-row md:items-center md:justify-between md:gap-4">
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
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
        <p className="mt-1 break-words text-[11px] leading-relaxed text-slate-400 font-mono sm:text-xs">
          Executive brain — status, tasks, briefing from backend{version ? ` · ${version}` : ''}{typeof uptimeHours === 'number' ? ` · ${uptimeHours.toFixed(1)}h uptime` : ''}
        </p>
      </div>
      <div className="flex w-full items-center gap-2.5 md:w-auto">
        <Button variant="cyber" size="sm" onClick={handleRefresh} leftIcon={<RefreshCw className="w-3.5 h-3.5" />} className="w-full text-xs font-mono md:w-auto">
          Refresh Director
        </Button>
      </div>
    </div>
  );
}
