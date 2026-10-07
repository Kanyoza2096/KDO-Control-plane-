import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Activity, Database, Server } from 'lucide-react';

interface FlowScoreGaugeProps {
  flowScore: number | null;
  eventBusStatus: 'flowing' | 'blocked' | 'unknown';
  dbStatus: 'writing' | 'failing' | 'unknown';
  servicesHealth: { healthy: number; total: number } | null;
}

/**
 * Pure projector — renders only values supplied by circulation snapshot.
 */
export function FlowScoreGauge({
  flowScore,
  eventBusStatus,
  dbStatus,
  servicesHealth,
}: FlowScoreGaugeProps) {
  const hasScore = flowScore != null && !Number.isNaN(flowScore);
  const score = hasScore ? Math.max(0, Math.min(100, flowScore as number)) : 0;
  const rotation = (score / 100) * 180 - 90;

  const badgeLabel = !hasScore
    ? 'NO DATA'
    : score >= 90
      ? 'OPTIMAL'
      : score >= 70
        ? 'STABLE'
        : 'DEGRADED';

  const badgeVariant = !hasScore
    ? 'secondary'
    : score > 85
      ? 'success'
      : score > 60
        ? 'warning'
        : 'rose';

  return (
    <Card variant="glass" className="p-5 flex flex-col justify-between space-y-4 font-mono">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          Flow Score & System Vitality
        </h2>
        <Badge variant={badgeVariant as any} size="sm">
          {badgeLabel}
        </Badge>
      </div>

      <div className="flex flex-col items-center justify-center py-2 relative">
        <div className="relative w-48 h-28 flex items-end justify-center overflow-hidden">
          <svg className="w-48 h-48 -mb-20" viewBox="0 0 100 100">
            <path
              d="M 10 50 A 40 40 0 0 1 90 50"
              fill="none"
              stroke="rgba(148,163,184,0.15)"
              strokeWidth="8"
              strokeLinecap="round"
            />
            {hasScore && (
              <path
                d="M 10 50 A 40 40 0 0 1 90 50"
                fill="none"
                stroke={score > 85 ? '#34d399' : score > 60 ? '#fbbf24' : '#f43f5e'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${(score / 100) * 126} 126`}
              />
            )}
          </svg>
          <div className="absolute bottom-0 text-center">
            <div className="text-3xl font-bold text-slate-100">
              {hasScore ? Math.round(score) : '—'}
            </div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">flow score</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-[10px]">
        <div className="rounded-lg bg-white/5 p-2 space-y-1">
          <div className="flex items-center gap-1 text-slate-400">
            <Activity className="w-3 h-3" /> Event bus
          </div>
          <div className="text-slate-200 font-semibold uppercase">
            {eventBusStatus === 'unknown' ? '—' : eventBusStatus}
          </div>
        </div>
        <div className="rounded-lg bg-white/5 p-2 space-y-1">
          <div className="flex items-center gap-1 text-slate-400">
            <Database className="w-3 h-3" /> Database
          </div>
          <div className="text-slate-200 font-semibold uppercase">
            {dbStatus === 'unknown' ? '—' : dbStatus}
          </div>
        </div>
        <div className="rounded-lg bg-white/5 p-2 space-y-1">
          <div className="flex items-center gap-1 text-slate-400">
            <Server className="w-3 h-3" /> Services
          </div>
          <div className="text-slate-200 font-semibold">
            {servicesHealth
              ? `${servicesHealth.healthy}/${servicesHealth.total}`
              : '—'}
          </div>
        </div>
      </div>
    </Card>
  );
}
