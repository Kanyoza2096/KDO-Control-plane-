import { PageContainer } from '../../components/layout/PageContainer';
import { EmailServiceHeader } from './EmailServiceHeader';
import { EmailServiceStats } from './EmailServiceStats';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';

export function EmailServicePage() {
  return <PageContainer>
    <EmailServiceHeader />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"><EmailServiceStats /></div>
    <LiveResourceList queryKey={['email','messages']} fetcher={() => api.getMessages()} listKeys={['messages','items','data']} title="Backend message ledger" columns={['Message','Status']} emptyHint="Backend returned no email records — not simulated" />
  </PageContainer>;
}
