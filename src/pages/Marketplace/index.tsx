import { PageContainer } from '../../components/layout/PageContainer';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
import { ShoppingBag } from 'lucide-react';

export function MarketplacePage() {
  return (
    <PageContainer>
      <div className="mb-4">
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-cyan-400" /> Marketplace
        </h1>
        <p className="text-sm text-slate-400 mt-1">Discover services and extensions exposed by the connected backend. Installation or purchase actions are not offered unless an authoritative mutation endpoint is available.</p>
      </div>
      <LiveResourceList
        queryKey={['marketplace', 'backend-records']}
        fetcher={() => api.getPlugins()}
        listKeys={['plugins', 'items', 'data', 'results']}
        title="Available backend services and extensions"
        columns={['Name / id', 'Status']}
        emptyHint="The backend returned no marketplace records. No sample listings are shown."
      />
    </PageContainer>
  );
}
