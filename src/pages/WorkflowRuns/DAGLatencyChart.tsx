import { Card } from '../../components/ui/Card';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
export function DAGLatencyChart() { return <Card variant="glass" className="p-4"><LiveResourceList queryKey={['workflow','dag','latency']} fetcher={()=>api.getWorkflowHistory()} listKeys={['steps','runs','history','items','data']} title="Backend workflow step telemetry" columns={['Step / run','Status']} emptyHint="No DAG step telemetry exposed by the backend — not simulated" /></Card>; }
