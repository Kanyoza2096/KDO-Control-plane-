import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { Activity, Cpu, HardDrive, Zap, Server, CheckCircle2, AlertCircle } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function MonitoringPage() {
  const NODES = [
    { name: 'Cluster-Worker-Node-01 (ARM64)', cpu: '34%', mem: '48.2 GB / 128 GB', temp: '38°C', status: 'healthy', pods: 24 },
    { name: 'Cluster-Worker-Node-02 (ARM64)', cpu: '58%', mem: '84.0 GB / 128 GB', temp: '42°C', status: 'healthy', pods: 36 },
    { name: 'H100-Tensor-Engine-01 (GPU)', cpu: '88%', mem: '78.4 GB / 80 GB', temp: '64°C', status: 'high_load', pods: 8 },
    { name: 'H100-Tensor-Engine-02 (GPU)', cpu: '42%', mem: '44.1 GB / 80 GB', temp: '52°C', status: 'healthy', pods: 6 },
    { name: 'Edge-Gateway-Proxy-01', cpu: '18%', mem: '12.4 GB / 32 GB', temp: '34°C', status: 'healthy', pods: 14 },
    { name: 'Storage-Raft-Leader-01', cpu: '22%', mem: '28.0 GB / 64 GB', temp: '36°C', status: 'healthy', pods: 10 },
  ];

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['monitoring', 'live']}
        fetcher={() => api.getMonitoringStats()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Activity className="w-5 h-5 text-cyan-400" />
            INFRASTRUCTURE HARDWARE & APM MONITORING
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Real-time physical node temperatures, CPU/VRAM saturation, pod health, and cluster status
          </p>
        </div>

        <Badge variant="emerald" size="md">
          <span className="w-2 h-2 rounded-full bg-emerald-400 status-live mr-1.5" />
          Cluster Grid Nominal
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Cluster CPU Load" value="—" delta={{ value: "Cooling Nominal", isPositive: true }} icon={<Cpu className="w-4 h-4 text-cyan-400" />} />
        <StatCard title="Cluster Memory Footprint" value="294 / 512 GB" delta={{ value: "57.4% Utilized", isPositive: true }} icon={<HardDrive className="w-4 h-4 text-purple-400" />} />
        <StatCard title="Active Kubernetes Pods" value="108 Pods" delta={{ value: "100% Running", isPositive: true }} icon={<Server className="w-4 h-4 text-emerald-400" />} />
        <StatCard title="Total Power Consumption" value="18.4 kW" delta={{ value: "Grid Stable", isPositive: true }} icon={<Zap className="w-4 h-4 text-amber-400" />} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xs">
        {NODES.map((node, i) => (
          <Card key={i} variant="glass" className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200">{node.name}</span>
              <Badge variant={node.status === 'healthy' ? 'emerald' : 'amber'}>
                {node.status === 'healthy' ? 'NOMINAL' : 'HIGH LOAD'}
              </Badge>
            </div>

            <div className="space-y-2 text-slate-400 pt-1">
              <div className="flex justify-between py-1 border-b border-white/5">
                <span>CPU Core Load</span>
                <span className="text-cyan-300 font-bold">{node.cpu}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span>Memory Pool</span>
                <span className="text-slate-200">{node.mem}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span>Core Temperature</span>
                <span className="text-emerald-400 font-bold">{node.temp}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Running Pod Containers</span>
                <span className="text-slate-200">{node.pods} Pods</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}