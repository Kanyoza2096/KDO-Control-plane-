import '../../styles/elite-operations-workspaces.css';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Play, Pause, Workflow, Activity } from 'lucide-react';
import { describeFieldValue } from '../../lib/activityLanguage';

export function DashboardWorkflowsTable() {
  const { workflows, toggleWorkflowStatus, showToast } = useStore();

  const handleToggle = async (id: string, name: string) => {
    try {
      await toggleWorkflowStatus(id);
      showToast(`Workflow command accepted for "${name}". Confirm the backend-reported status in Workflow Control.`);
    } catch (error: any) {
      showToast(`Workflow command failed: ${error?.message || 'backend error'}`);
    }
  };

  return (
    <div className="elite-dashboard-workflows">
    <Card className="w-full justify-between">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Workflow className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Workflow activity
          </h3>
        </div>
        <Badge variant="cyan" size="sm">
          {workflows.length ? `${workflows.length} workflows` : 'none'}
        </Badge>
      </div>

      <div className="overflow-x-auto w-full">
        <table className="w-full text-left font-mono text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-500 text-[11px] uppercase tracking-wider">
              <th className="pb-2.5 font-medium">Pipeline Name</th>
              <th className="pb-2.5 font-medium hidden md:table-cell">Execution engine</th>
              <th className="pb-2.5 font-medium">Health</th>
              <th className="pb-2.5 font-medium hidden sm:table-cell">Throughput</th>
              <th className="pb-2.5 font-medium hidden sm:table-cell">Latency</th>
              <th className="pb-2.5 font-medium">Status</th>
              <th className="pb-2.5 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {workflows.map((wf) => (
              <tr key={wf.id} className="hover:bg-slate-800/30 transition-colors">
                <td className="py-2.5 font-medium text-slate-200">
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${wf.status === 'running' ? 'bg-emerald-400 status-live' : 'bg-amber-400'}`} />
                    <span>{wf.name}</span>
                  </div>
                </td>
                <td className="py-2.5 text-slate-400 hidden md:table-cell">{wf.runtime}</td>
                <td className="py-2.5">
                  <span className="text-emerald-400 font-bold tabular-nums">{wf.healthScore != null ? `${wf.healthScore}%` : '—'}</span>
                </td>
                <td className="py-2.5 text-cyan-300 font-bold tabular-nums hidden sm:table-cell">{wf.throughput}</td>
                <td className="py-2.5 text-slate-300 tabular-nums hidden sm:table-cell">{wf.latencyMs != null ? `${wf.latencyMs}ms` : '—'}</td>
                <td className="py-2.5">
                  <Badge
                    variant={wf.status === 'running' ? 'success' : wf.status === 'failed' ? 'error' : 'warning'}
                    size="sm"
                  >
                    {describeFieldValue('status', wf.status)}
                  </Badge>
                </td>
                <td className="py-2.5 text-right">
                  <Button
                    size="sm"
                    variant={wf.status === 'running' ? 'outline' : 'cyber'}
                    onClick={() => void handleToggle(wf.id, wf.name)}
                    className="text-[11px] py-1 px-2.5"
                    leftIcon={wf.status === 'running' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  >
                    {wf.status === 'running' ? 'Pause' : 'Resume'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
    </div>
  );
}
