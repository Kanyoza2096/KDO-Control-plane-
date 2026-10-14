import { PageContainer } from '../../components/layout/PageContainer';
import { RuleBuilderHeader } from './RuleBuilderHeader';
import { RuleBuilderStats } from './RuleBuilderStats';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';

export function RuleBuilderPage() {
  return <PageContainer>
    <RuleBuilderHeader activeCount={0} />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"><RuleBuilderStats /></div>
    <LiveResourceList queryKey={['rules','live']} fetcher={() => api.getRules()} listKeys={['rules','items','data']} title="Live automation rules" columns={['Rule','Status']} emptyHint="Backend returned no rules — not simulated" />
  </PageContainer>;
}
