import { PageContainer } from '../../components/layout/PageContainer';
import { EventHeader } from './EventHeader';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';

export function EventDashboardPage() {
  return <PageContainer>
    <EventHeader onHostEvent={() => { throw new Error('Event hosting is not exposed by the current backend contract'); }} />
    <LiveResourceList queryKey={['events','live']} fetcher={() => api.getEvents()} listKeys={['events','items','data']} title="Live backend events" columns={['Event','Status']} emptyHint="Backend returned no events — not simulated" />
  </PageContainer>;
}
