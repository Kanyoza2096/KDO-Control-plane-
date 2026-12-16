import { describeFieldValue } from '../../lib/activityLanguage';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Cpu, RefreshCw, Thermometer, Radio } from 'lucide-react';

export function SubsystemStatusGrid({ filterQuery = '' }: { filterQuery?: string }) {
  const { subsystems, selectedSubsystem, setSelectedSubsystem, recalibrateSubsystem } = useStore();
  const visibleSubsystems = subsystems.filter((sub) => `${sub.name} ${sub.code} ${sub.status}`.toLowerCase().includes(filterQuery.trim().toLowerCase()));
  const operational = subsystems.filter((sub) => ['nominal', 'healthy', 'operational'].includes(String(sub.status ?? '').toLowerCase())).length;
  const statusTone = (status: unknown) => {
    const normalized = String(status ?? 'unknown').toLowerCase();
    if (['nominal', 'healthy', 'operational'].includes(normalized)) return { dot: 'bg-emerald-400', badge: 'success' as const, label: 'HEALTHY' };
    if (['warning', 'degraded'].includes(normalized)) return { dot: 'bg-amber-400', badge: 'warning' as const, label: describeFieldValue('status', normalized) };
    if (['critical', 'failed', 'unhealthy', 'error'].includes(normalized)) return { dot: 'bg-rose-400', badge: 'danger' as const, label: normalized.toUpperCase() };
    if (['offline', 'disconnected'].includes(normalized)) return { dot: 'bg-slate-500', badge: 'default' as const, label: normalized.toUpperCase() };
    return { dot: 'bg-slate-500', badge: 'default' as const, label: 'UNKNOWN' };
  };

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Subsystem Status Matrix
          </h3>
        </div>
        <Badge variant={subsystems.length && operational === subsystems.length ? 'success' : 'warning'} size="sm">
          {subsystems.length ? `${operational} / ${subsystems.length} OPERATIONAL` : 'OPERATIONAL: UNKNOWN'}
        </Badge>
      </div>

      <div className="space-y-2.5 overflow-y-auto max-h-[260px] pr-1">
        {visibleSubsystems.length === 0 ? <div className="py-8 text-center text-xs text-slate-500">{subsystems.length ? 'No subsystems match this search.' : 'No backend subsystem records observed.'}</div> : visibleSubsystems.map((sub) => {
          const isSelected = selectedSubsystem?.id === sub.id;
          const tone = statusTone(sub.status);
          return (
            <div
              role="button"
              tabIndex={0}
              key={sub.id}
              onClick={() => setSelectedSubsystem(sub)}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedSubsystem(sub); } }}
              aria-pressed={isSelected}
              aria-label={`Inspect subsystem ${sub.name}; status ${tone.label}`}
              className={`w-full text-left p-2.5 rounded-xl border text-xs font-mono transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${
                isSelected
                  ? 'bg-sky-950/40 border-sky-500/60 shadow-lg shadow-sky-950/50'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${tone.dot}`} aria-hidden="true" />
                  <span className="font-bold text-slate-100">{sub.name}</span>
                </div>
                <Badge
                  variant={tone.badge}
                  size="sm"
                >
                  {tone.label}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-400 bg-[#080c16] p-2 rounded-lg border border-slate-800/80 mb-2">
                <div>LOAD: <strong className="text-cyan-300">{sub.loadPercentage == null ? '—' : `${sub.loadPercentage}%`}</strong></div>
                <div>TEMP: <strong className="text-slate-200">{sub.temperatureC == null ? '—' : `${sub.temperatureC}°C`}</strong></div>
                <div>LINKS: <strong className="text-emerald-400">{sub.connections == null ? '—' : sub.connections}</strong></div>
              </div>

              <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
                <span>ORBIT SPEED: {sub.speed == null ? '—' : `${sub.speed}x`}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    recalibrateSubsystem(sub.id);
                  }}
                  className="text-[10px] py-0.5 px-2 text-cyan-400 hover:bg-cyan-950/40"
                  leftIcon={<RefreshCw className="w-2.5 h-2.5" />}
                >
                  Recalibrate
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex justify-between">
        <span>TOPOLOGY: {subsystems.length ? 'BACKEND-REPORTED' : 'UNKNOWN'}</span>
        <span>LATENCY: {subsystems.some((sub) => sub.latencyMs != null) ? 'OBSERVED' : 'NOT REPORTED'}</span>
      </div>
    </Card>
  );
}
