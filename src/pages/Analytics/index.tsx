import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { LineChart, BarChart3, TrendingUp, Filter, Users, Eye, ArrowUpRight, Zap } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function AnalyticsPage() {
  const [range, setRange] = useState('30d');

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['analytics', 'live']}
        fetcher={() => api.getAnalytics()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <LineChart className="w-5 h-5 text-cyan-400" />
            COMPREHENSIVE TELEMETRY & PRODUCT ANALYTICS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Multi-dimensional event cohorts, retention funnels, active DAU/MAU, and compute usage
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['7d', '30d', '90d', '1y'].map((r) => (
            <Button
              key={r}
              size="sm"
              variant={range === r ? 'cyber' : 'secondary'}
              onClick={() => setRange(r)}
            >
              {r}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Daily Users (DAU)" value="—" delta={{ value: "+18.4% WoW", isPositive: true }} icon={<Users className="w-4 h-4 text-cyan-400" />} />
        <StatCard title="Total Event Stream" value="128.4M" delta={{ value: "+4.2% ingress", isPositive: true }} icon={<Eye className="w-4 h-4 text-emerald-400" />} />
        <StatCard title="Query Conversion" value="—" delta={{ value: "High conversion", isPositive: true }} icon={<TrendingUp className="w-4 h-4 text-purple-400" />} />
        <StatCard title="Avg Session Duration" value="18m 42s" delta={{ value: "+2m vs last week", isPositive: true }} icon={<Zap className="w-4 h-4 text-amber-400" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-white/5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              Event Cohort Analysis (DAU / MAU Ratio: 68%)
            </h2>
          </div>

          <div className="h-44 flex items-end gap-2 pt-6 px-2">
            {[45, 62, 78, 54, 88, 92, 105, 96, 120, 114, 130, 142].map((v, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                <div style={{ height: `${v}px` }} className="w-full bg-cyan-500/30 hover:bg-cyan-400/70 rounded-t-sm transition-all border-t border-cyan-400" />
                <span className="text-[10px] text-slate-500">W{i + 1}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-white/5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Top User Action Segments
            </h2>
          </div>

          <div className="space-y-2.5">
            {[
              { segment: 'Neural Model Inference Queries', pct: 44, color: 'bg-cyan-500' },
              { segment: 'Zero-Trust Policy Validation', pct: 28, color: 'bg-purple-500' },
              { segment: 'Workflow DAG Pipeline Triggers', pct: 18, color: 'bg-emerald-500' },
              { segment: 'Direct API Endpoint Calls', pct: 10, color: 'bg-amber-500' },
            ].map((s, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>{s.segment}</span>
                  <span className="font-bold">{s.pct}%</span>
                </div>
                <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                  <div style={{ width: `${s.pct}%` }} className={`h-full ${s.color} rounded-full`} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}