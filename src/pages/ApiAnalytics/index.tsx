import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { ApiAnalyticsHeader } from './ApiAnalyticsHeader';
import { ApiAnalyticsStats } from './ApiAnalyticsStats';
import { LatencyPercentilesChart } from './LatencyPercentilesChart';
import { EndpointsTable } from './EndpointsTable';
import { EndpointMetric } from './types';

export function ApiAnalyticsPage() {
  const [timeRange, setTimeRange] = useState('24h');

  const endpoints: EndpointMetric[] = [
    { method: 'POST', path: '/api/v1/inference/stream', requests: '1.42M', p95: '42ms', p99: '84ms', errorRate: '0.01%', status: 'nominal' },
    { method: 'GET', path: '/api/v1/telemetry/nodes', requests: '890K', p95: '12ms', p99: '24ms', errorRate: '0.00%', status: 'nominal' },
    { method: 'POST', path: '/api/v1/rules/evaluate', requests: '640K', p95: '18ms', p99: '35ms', errorRate: '0.04%', status: 'nominal' },
    { method: 'POST', path: '/api/v1/governance/vote', requests: '120K', p95: '65ms', p99: '110ms', errorRate: '0.02%', status: 'nominal' },
    { method: 'POST', path: '/api/v1/grid/switch', requests: '45K', p95: '8ms', p99: '15ms', errorRate: '0.00%', status: 'nominal' },
  ];

  return (
    <PageContainer>
      <ApiAnalyticsHeader timeRange={timeRange} setTimeRange={setTimeRange} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ApiAnalyticsStats />
      </div>

      <div className="space-y-4">
        <LatencyPercentilesChart />
        <EndpointsTable endpoints={endpoints} />
      </div>
    </PageContainer>
  );
}
