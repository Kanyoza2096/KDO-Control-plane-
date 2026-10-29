import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { Briefcase, TrendingUp, FileSpreadsheet, Download } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function MISManagerPage() {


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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card variant="glass" className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Executive KPI telemetry</h2>
          </div>
          <p className="text-xs font-mono text-slate-500">No authoritative cost, efficiency, tenant-growth, or SLA series is exposed to this page yet. Metrics remain unknown rather than fabricated.</p>
        </Card>
        <Card variant="glass" className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Executive deliverables</h2>
          </div>
          <p className="text-xs font-mono text-slate-500">No milestone ledger is rendered until the backend provides authoritative records.</p>
        </Card>
      </div>
    </PageContainer>
  );
}