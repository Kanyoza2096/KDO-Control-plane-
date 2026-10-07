import { Card } from '../../components/ui/Card';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
export function CIPipelineStatus() {
  return <Card variant="glass" className="p-4"><LiveResourceList queryKey={['github','ci','live']} fetcher={() => api.getRepos()} listKeys={['jobs','pipelines','repositories','items','data']} title="Backend repository / CI records" columns={['Repository / job','Status']} emptyHint="No CI records exposed by the backend — not simulated" /></Card>;
}
