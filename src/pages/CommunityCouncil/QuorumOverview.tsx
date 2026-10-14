import { Card } from '../../components/ui/Card';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
export function QuorumOverview() { return <Card variant="glass" className="p-4"><LiveResourceList queryKey={['council','quorum','live']} fetcher={()=>api.getCouncilStats()} listKeys={['members','seats','guilds','items','data']} title="Live council quorum data" columns={['Council member / guild','Status']} emptyHint="Backend returned no quorum records — not simulated" /></Card>; }
