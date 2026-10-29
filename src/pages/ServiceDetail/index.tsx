import { PageContainer } from '../../components/layout/PageContainer';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';

export function ServiceDetailPage() {
  return (
    <PageContainer>
      <div className="mb-4">
        <h1 className="text-xl font-bold text-slate-100">Service Details</h1>
        <p className="text-sm text-slate-400 mt-1">Explore service records exposed by the backend. Detail fields appear only when returned by the service contract.</p>
      </div>
      <LiveResourceList
        queryKey={['services', 'live']}
        fetcher={() => api.getServices()}
        listKeys={['services', 'items', 'data', 'results']}
        title="Available services"
        columns={['Name / id', 'Status']}
        emptyHint="No service records were returned by the backend. No service details are fabricated."
      />
    </PageContainer>
  );
}
