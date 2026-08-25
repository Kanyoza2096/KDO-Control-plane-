import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { LiveLogsHeader } from './LiveLogsHeader';
import { LiveLogsStats } from './LiveLogsStats';
import { LogViewer } from './LogViewer';
import { FilterPanel } from './FilterPanel';
import { EBPFStreamPanel } from './eBPFStreamPanel';
import { LogEntry } from './types';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function LiveLogsPage() {
  const { showToast } = useStore();
  const [isStreaming, setIsStreaming] = useState(true);
  const [filter, setFilter] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');

  const [logs, setLogs] = useState<LogEntry[]>([]);

  const toggleStream = () => {
    setIsStreaming(!isStreaming);
    showToast(isStreaming ? 'Live log stream paused' : 'Live log stream resumed');
  };

  const clearLogs = () => {
    setLogs([]);
    showToast('Log buffer cleared');
  };

  const filteredLogs = logs.filter(l => {
    if (selectedLevel !== 'ALL' && l.level !== selectedLevel) return false;
    return true;
  });

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['logs', 'live']}
        fetcher={() => api.getRecentLogs()}
        listKeys={['logs','items','data','entries']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <LiveLogsHeader
        isStreaming={isStreaming}
        onToggleStream={toggleStream}
        onClear={clearLogs}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <LiveLogsStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <LogViewer logs={filteredLogs} filter={filter} />
        </BentoItem>

        <BentoItem span="tall-3">
          <FilterPanel
            filter={filter}
            setFilter={setFilter}
            selectedLevel={selectedLevel}
            setSelectedLevel={setSelectedLevel}
          />
        </BentoItem>

        <BentoItem span="tall-3">
          <EBPFStreamPanel />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}