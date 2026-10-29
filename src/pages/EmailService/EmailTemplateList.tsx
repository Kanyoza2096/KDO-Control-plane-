import { Card } from '../../components/ui/Card';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
export function EmailTemplateList() {
  return <Card variant="glass" className="p-4"><LiveResourceList queryKey={['email','templates','live']} fetcher={() => api.getMessages()} listKeys={['templates','items','data','messages']} title="Backend email records" columns={['Template / message','Status']} emptyHint="No email template records exposed by the backend — not simulated" /></Card>;
}
