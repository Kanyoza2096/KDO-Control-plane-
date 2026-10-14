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

  const endpoints: EndpointMetric[] = [];


  return (
    <PageContainer>
      <ApiAnalyticsHeader timeRange={timeRange} setTimeRange={setTimeRange} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ApiAnalyticsStats />
      </div>

      <div className="space-y-4">
        <LatencyPercentilesChart />
        {endpoints.length > 0 ? <EndpointsTable endpoints={endpoints} /> : (
          <div className="rounded-xl border border-white/10 bg-slate-950/40 p-6 text-center font-mono">
            <div className="text-slate-200 font-semibold">LIVE API TELEMETRY UNAVAILABLE</div>
            <div className="text-slate-500 text-xs mt-1">No authoritative endpoint percentile dataset is exposed by the current backend contract.</div>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
