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
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { useStore } from '../../store/useStore';

/**
 * Live Logs / Traces — backend rows only.
 * Simulation interval removed from LogViewer.
 */
export function LiveLogsPage() {
  const [filter, setFilter] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const logsQuery = useBackendQuery(['logs', 'recent'], () => api.getRecentLogs(200), {
    refetchInterval: 8_000,
  });

  const tracesQuery = useBackendQuery(['traces', 'recent'], () => api.getTracesRecent(), {
    refetchInterval: 15_000,
  });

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

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (selectedLevel !== 'ALL' && String(l.level).toUpperCase() !== selectedLevel) return false;
      return true;
    });
  }, [logs, selectedLevel]);

  const traceCount = asList(tracesQuery.data, ['traces', 'items', 'data', 'spans']).length;

  return (
    <PageContainer>
      <div className="flex items-center gap-2 mb-1">
        <Badge
          variant={
            link === 'live' ? 'success' : link === 'stale' || link === 'degraded' ? 'warning' : 'default'
          }
          liveDot={link === 'live'}
        >
          {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
        </Badge>
        {traceCount > 0 && (
          <Badge variant="cyan" size="sm">
            {traceCount} recent traces
          </Badge>
        )}
      </div>

      <LiveLogsHeader
        isStreaming={!logsQuery.isError && link === 'live'}
        onToggleStream={() => logsQuery.refetch()}
        onClear={() => {/* buffer is server-side; local clear not meaningful */}}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <LiveLogsStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <LogViewer
            logs={filteredLogs}
            filter={filter}
            isStreaming={link === 'live'}
            sourceLabel={
              logsQuery.isLoading
                ? 'loading…'
                : logsQuery.isError
                  ? 'backend error'
                  : `${logs.length} lines from GET /logs/recent`
            }
          />
        </BentoItem>

        <BentoItem span="tall-3">
          <FilterPanel
            filter={filter}
            setFilter={setFilter}
            selectedLevel={selectedLevel}
            setSelectedLevel={setSelectedLevel}
          />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}

export default LiveLogsPage;
