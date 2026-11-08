import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { Badge } from '../../components/ui/Badge';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { asList } from '../../components/ui/AwaitingTelemetry';
import { LiveLogsHeader } from './LiveLogsHeader';
import { LiveLogsStats } from './LiveLogsStats';
import { LogViewer } from './LogViewer';
import { FilterPanel } from './FilterPanel';
import type { LogEntry } from './types';
import { formatAge } from '../../lib/observability';

/** Backend log records refreshed through REST polling; this page is not a push stream. */
export function LiveLogsPage() {
  const [filter, setFilter] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const logsQuery = useBackendQuery(['logs', 'recent'], () => api.getRecentLogs(200), { refetchInterval: 8_000 });
  const tracesQuery = useBackendQuery(['traces', 'recent'], () => api.getTracesRecent(), { refetchInterval: 15_000 });
  const logs: LogEntry[] = useMemo(() => {
    const list = asList(logsQuery.data, ['logs', 'items', 'data', 'entries', 'records']);
    return list.map((row: any, i: number) => ({
      id: String(row.id ?? row.ts ?? i),
      timestamp: row.timestamp ?? row.ts ?? row.time ?? row.created_at ?? '',
      level: row.level ?? row.severity ?? 'INFO',
      message: row.message ?? row.msg ?? row.line ?? row.body ?? '',
      source: row.source ?? row.service ?? row.subsystem,
      ...row,
    })) as LogEntry[];
  }, [logsQuery.data]);
  const filteredLogs = useMemo(() => logs.filter((l) =>
    selectedLevel === 'ALL' || String(l.level).toUpperCase() === selectedLevel
  ), [logs, selectedLevel]);
  const traceCount = asList(tracesQuery.data, ['traces', 'items', 'data', 'spans']).length;
  const lastLogUpdate = logsQuery.dataUpdatedAt
    ? new Date(logsQuery.dataUpdatedAt).toISOString()
    : null;

  return (
    <PageContainer>
      <div className="kdo-live-logs-page kdo-phase8-live-logs">
        <div className="kdo-live-logs-status flex items-center gap-2 mb-1">
          <Badge
            variant={logsQuery.isError ? 'error' : logsQuery.isFetching ? 'warning' : 'cyan'}
          >
            {logsQuery.isError
              ? 'LOG API ERROR'
              : logsQuery.isFetching
                ? 'FETCHING LOGS'
                : `REST POLLING · 8s · ${formatAge(lastLogUpdate)}`}
          </Badge>
          {traceCount > 0 && <Badge variant="cyan" size="sm">{traceCount} recent traces</Badge>}
        </div>
        <LiveLogsHeader
          isRefreshing={logsQuery.isFetching || tracesQuery.isFetching}
          onRefresh={() => {
            void logsQuery.refetch();
            void tracesQuery.refetch();
          }}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <LiveLogsStats />
        </div>
        <BentoGrid>
          <BentoItem span="hero">
            <LogViewer
              logs={filteredLogs}
              filter={filter}
              isPolling={!logsQuery.isError}
              sourceLabel={logsQuery.isLoading ? 'loading…' : logsQuery.isError ? 'backend error' : `${logs.length} lines from GET /logs/recent`}
            />
          </BentoItem>
          <BentoItem span="tall-3">
            <FilterPanel filter={filter} setFilter={setFilter} selectedLevel={selectedLevel} setSelectedLevel={setSelectedLevel} />
          </BentoItem>
        </BentoGrid>
      </div>
    </PageContainer>
  );
}

export default LiveLogsPage;
