import { Card } from '../../components/ui/Card';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
export function EBPFStreamPanel() {
  return <Card variant="glass" className="p-4"><LiveResourceList queryKey={['logs','ebpf','live']} fetcher={() => api.getRecentLogs(100)} listKeys={['logs','items','data']} title="Live backend kernel / log telemetry" columns={['Record','Status']} emptyHint="No kernel probe telemetry exposed by the backend — not simulated" /></Card>;
}
