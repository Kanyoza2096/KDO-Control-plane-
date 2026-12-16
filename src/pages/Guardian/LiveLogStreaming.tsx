import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Terminal } from 'lucide-react';
import { describeActivityType } from '../../lib/activityLanguage';

/**
 * Guardian log records — backend rows refreshed through REST polling.
 * This panel does not claim a push-stream subscription.
 */
export function LiveLogStreaming() {
  const q = useBackendQuery(['guardian', 'logs'], () => api.getRecentLogs(40), {
    refetchInterval: 10_000,
  });

  const lines = asList(q.data, ['logs', 'items', 'data', 'entries']).map((row: any, i: number) => {
    const ts = row.timestamp ?? row.ts ?? row.time ?? '';
    const level = row.level ?? '';
    const rawMessage = String(row.message ?? row.msg ?? row.line ?? row.event_name ?? row.action ?? 'Structured log record · ' + Object.keys(row ?? {}).length + ' fields');
    const msg = /^[a-z][a-z0-9]*(?:[._][a-z0-9_-]+)+$/.test(rawMessage) ? describeActivityType(rawMessage) : rawMessage;
    return {
      id: String(row.id ?? i),
      text: `${ts ? new Date(ts).toLocaleTimeString() + ' ' : ''}${level ? `[${level}] ` : ''}${msg}`,
      level: String(level).toUpperCase(),
    };
  });

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Guardian log records
          </h3>
        </div>
        <Badge variant={q.isError ? 'error' : q.isFetching ? 'warning' : lines.length ? 'cyan' : 'default'} size="sm">
          {q.isLoading ? 'LOADING' : q.isError ? 'ERROR' : q.isFetching ? 'FETCHING' : 'REST POLLING · 10s'}
        </Badge>
      </div>

      {q.isLoading && lines.length === 0 && (
        <AwaitingTelemetry label="Loading logs" className="border-0 py-8" />
      )}
      {q.isError && (
        <AwaitingTelemetry error={q.error?.message || 'Logs unreachable'} className="border-0 py-8" />
      )}
      {!q.isLoading && !q.isError && lines.length === 0 && (
        <AwaitingTelemetry
          label="No log lines"
          detail="GET /logs/recent returned no rows — refreshed every 10 seconds; not a push stream"
          className="border-0 py-8"
        />
      )}

      {lines.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[#070a12] border border-slate-800 font-mono text-[11px] space-y-1.5 overflow-y-auto max-h-[220px] leading-relaxed">
          {lines.map((log) => (
            <div
              key={log.id}
              className={`hover:bg-slate-900/60 p-1 rounded transition-colors ${
                log.level.includes('ERR') || log.level.includes('FATAL')
                  ? 'text-rose-400'
                  : log.level.includes('WARN')
                    ? 'text-amber-300'
                    : 'text-emerald-300/90'
              }`}
            >
              {log.text}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
