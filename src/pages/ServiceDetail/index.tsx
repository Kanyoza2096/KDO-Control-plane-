import { PageContainer } from '../../components/layout/PageContainer';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';

export function ServiceDetailPage() {
  const { setCurrentPage } = useStore();
  return (
    <PageContainer>
      <button type="button" onClick={() => setCurrentPage('architecture')} className="mb-4 text-xs font-mono text-cyan-400 hover:text-cyan-300">← Back to organism map</button>
      <LiveResourceList
        queryKey={['services', 'live']}
        fetcher={() => api.getServices()}
        listKeys={['services', 'items', 'data']}
        title="Service records"
        columns={['Name / id', 'Status']}
        emptyHint="No service record was returned by the backend. Health, replicas and pod data are not simulated."
      />
    </PageContainer>
  );
}
