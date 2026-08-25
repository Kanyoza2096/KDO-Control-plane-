import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { useStore } from '../../store/useStore';
import { GitMerge, Play, Pause, RefreshCw, Plus, CheckCircle, Clock, Zap } from 'lucide-react';

export function WorkflowsPage() {
  const { workflows, toggleWorkflowStatus, showToast } = useStore();
  const [filter, setFilter] = useState<'all' | 'running' | 'paused'>('all');

  const filtered = workflows.filter(w => filter === 'all' || w.status === filter);

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <GitMerge className="w-5 h-5 text-cyan-400" />
            WORKFLOW ENGINE & DAG PIPELINES
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Workflow list and controls — data from the Kanyoza backend only
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['all', 'running', 'paused'].map((st) => (
            <Button
              key={st}
              size="sm"
              variant={filter === st ? 'cyber' : 'secondary'}
              onClick={() => setFilter(st as any)}
            >
              {st.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active DAGs" value={workflows.length ? `${workflows.filter(w => w.status === 'running').length}` : '—'} icon={<Play className="w-4 h-4 text-emerald-400" />} />
        <StatCard title="Total Pipeline Speed" value="—" icon={<Zap className="w-4 h-4 text-cyan-400" />} />
        <StatCard title="Average Latency" value="—" icon={<Clock className="w-4 h-4 text-purple-400" />} />
        <StatCard title="Pipeline SLA" value="—" icon={<CheckCircle className="w-4 h-4 text-emerald-400" />} />
      </div>

      <Card variant="glass" className="p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
            Registered Pipeline Execution Units
          </h2>
          <Button size="sm" variant="primary" onClick={() => showToast('DAG Builder initialized.')} icon={<Plus className="w-3.5 h-3.5" />}>
            New Pipeline
          </Button>
        </div>

        <div className="space-y-3">
          {filtered.map((wf) => (
            <div
              key={wf.id}
              className="p-4 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs font-mono hover:border-white/10 transition-colors"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-100">{wf.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-white/5">
                    {wf.category}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                  <span>Runtime: <strong className="text-cyan-400">{wf.runtime}</strong></span>
                  <span>Throughput: <strong className="text-slate-200">{wf.throughput}</strong></span>
                  <span>Latency: <strong className="text-emerald-400">{wf.latencyMs}ms</strong></span>
                  <span>Health: <strong className="text-purple-400">{wf.healthScore}%</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Badge variant={wf.status === 'running' ? 'emerald' : 'amber'}>
                  {wf.status.toUpperCase()}
                </Badge>
                <Button
                  size="sm"
                  variant={wf.status === 'running' ? 'secondary' : 'primary'}
                  onClick={() => toggleWorkflowStatus(wf.id)}
                  icon={wf.status === 'running' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                >
                  {wf.status === 'running' ? 'Pause' : 'Resume'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}
