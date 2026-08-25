import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { CalendarClock, Play, Pause, Plus, Clock, RefreshCw, Trash2, CheckCircle2 } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface CronJob {
  id: string;
  name: string;
  schedule: string;
  target: string;
  lastRun: string;
  nextRun: string;
  status: 'active' | 'paused';
}

export function SchedulerPage() {
  const { showToast } = useStore();
  const [jobs, setJobs] = useState<CronJob[]>([]);

  const toggleJob = (id: string) => {
    setJobs(jobs.map(j => j.id === id ? { ...j, status: j.status === 'active' ? 'paused' : 'active' } : j));
    showToast('Scheduled task status updated.');
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['schedule', 'live']}
        fetcher={() => api.getSchedule()}
        listKeys={['schedule','slots','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <CalendarClock className="w-5 h-5 text-cyan-400" />
            CRON SCHEDULER & RECURRING WORKERS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Precision time-based execution triggers, automated cron workers, and failover runbooks
          </p>
        </div>

        <Button onClick={() => showToast('New cron job modal opened.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Schedule Job
        </Button>
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Active Cron Task Registry ({jobs.length})
          </h2>
        </div>

        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-white/10 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <span className="font-semibold text-sm text-slate-200">{job.name}</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                  <span className="text-purple-300 font-bold">{job.schedule}</span>
                  <span>Target: <strong className="text-slate-300">{job.target}</strong></span>
                  <span>Last: <strong className="text-emerald-400">{job.lastRun}</strong></span>
                  <span>Next: <strong className="text-cyan-300">{job.nextRun}</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={job.status === 'active' ? 'emerald' : 'secondary'}>
                  {job.status.toUpperCase()}
                </Badge>
                <Button
                  size="sm"
                  variant={job.status === 'active' ? 'secondary' : 'primary'}
                  onClick={() => toggleJob(job.id)}
                  icon={job.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                >
                  {job.status === 'active' ? 'Pause' : 'Activate'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}