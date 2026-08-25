import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { Briefcase, TrendingUp, DollarSign, PieChart, Users, FileSpreadsheet, Download } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function MISManagerPage() {
  const KPIS = [
    { title: 'Cluster Infrastructure Cost', value: '$48,290 / mo', delta: { value: '-8.4% compute efficiency', isPositive: true }, icon: <DollarSign className="w-4 h-4 text-emerald-400" /> },
    { title: 'Operational Efficiency Ratio', value: '94.2%', delta: { value: '+2.1% MoM', isPositive: true }, icon: <TrendingUp className="w-4 h-4 text-cyan-400" /> },
    { title: 'Active Tenant Organizations', value: '142 Orgs', delta: { value: '+12 new this month', isPositive: true }, icon: <Users className="w-4 h-4 text-purple-400" /> },
    { title: 'Overall SLA Uptime', value: '—', delta: { value: 'from backend when available', isPositive: true }, icon: <Briefcase className="w-4 h-4 text-amber-400" /> },
  ];

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['mis', 'live']}
        fetcher={() => api.getPlugins()}
        listKeys={['plugins','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Briefcase className="w-5 h-5 text-cyan-400" />
            MIS MANAGER & EXECUTIVE REPORTING
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Management Information Systems, operational KPIs, compute cost modeling, and organizational reports
          </p>
        </div>

        <Button variant="primary" icon={<Download className="w-4 h-4" />}>
          Export Executive PDF
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {KPIS.map((kpi, i) => (
          <div key={i}>
            <StatCard label={kpi.title} value={kpi.value} delta={kpi.delta} icon={kpi.icon} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <PieChart className="w-4 h-4 text-cyan-400" />
            Compute & Cloud Cost Breakdown
          </h2>

          <div className="space-y-2 text-slate-400">
            <div className="flex justify-between py-1.5 border-b border-white/5">
              <span>H100 GPU Inference Pool (8x SXM5)</span>
              <span className="text-slate-200 font-bold">$28,400 (58.8%)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/5">
              <span>ARM64 Neoverse Compute Cluster</span>
              <span className="text-slate-200 font-bold">$11,200 (23.2%)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/5">
              <span>Cross-Region Network Ingress / Egress</span>
              <span className="text-slate-200 font-bold">$5,400 (11.2%)</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span>Encrypted KMS & Object Storage</span>
              <span className="text-slate-200 font-bold">$3,290 (6.8%)</span>
            </div>
          </div>
        </Card>

        <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
            Monthly Milestone Deliverables
          </h2>

          <div className="space-y-2">
            {[
              { task: 'Sub-1ms Raft Consensus Upgrade', status: 'COMPLETED', lead: 'Overseer-Alpha' },
              { task: 'Zero-Trust HSM Key Rotation Phase II', status: 'IN_PROGRESS', lead: 'Sentinel-Prime' },
              { task: 'Cryo-Zone Thermal Grid Failover Test', status: 'COMPLETED', lead: 'Switch-Matrix' },
              { task: 'Multi-Tenant Quota Allocation Engine', status: 'SCHEDULED', lead: 'Director-Core' },
            ].map((m, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-slate-200 font-semibold block">{m.task}</span>
                  <span className="text-[10px] text-slate-500">Lead: {m.lead}</span>
                </div>
                <Badge variant={m.status === 'COMPLETED' ? 'emerald' : m.status === 'IN_PROGRESS' ? 'cyan' : 'secondary'}>
                  {m.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}