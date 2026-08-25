import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { useStore } from '../../store/useStore';
import { Server, Activity, ArrowLeft, RefreshCw, CheckCircle2, Shield, Cpu } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function ServiceDetailPage() {
  const { setCurrentPage } = useStore();

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['services', 'live']}
        fetcher={() => api.getServices()}
        listKeys={['services','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" onClick={() => setCurrentPage('services')} icon={<ArrowLeft className="w-4 h-4" />}>
            Back
          </Button>
          <div>
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <Server className="w-5 h-5 text-cyan-400" />
              SERVICE: INFERENCE-GATEWAY-V2
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Service ID: srv-inf-gw-02 · Region: us-east-1a · Replicas: 8 / 8 Healthy
            </p>
          </div>
        </div>

        <Badge variant="emerald" size="md">
          Healthy & Ready
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Throughput" value="—" icon={<Activity className="w-4 h-4 text-cyan-400" />} />
        <StatCard title="P95 Latency" value="—" icon={<Cpu className="w-4 h-4 text-emerald-400" />} />
        <StatCard title="Memory Usage" value="14.2 / 32 GB" icon={<Server className="w-4 h-4 text-purple-400" />} />
        <StatCard title="Error Rate" value="—" icon={<Shield className="w-4 h-4 text-cyan-400" />} />
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Active Container Pod Instances</h2>

        <div className="space-y-2">
          {['inf-gw-pod-01', 'inf-gw-pod-02', 'inf-gw-pod-03', 'inf-gw-pod-04'].map((pod, i) => (
            <div key={i} className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="font-bold text-slate-200">{pod}</span>
                <span className="text-slate-500 text-[11px]">IP: 10.244.1.{10 + i}</span>
              </div>
              <span className="text-emerald-400 font-bold">100% HEALTHY</span>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}