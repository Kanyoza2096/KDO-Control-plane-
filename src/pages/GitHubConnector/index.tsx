import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { GitHubHeader } from './GitHubHeader';
import { GitHubStats } from './GitHubStats';
import { CIPipelineStatus } from './CIPipelineStatus';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';

export function GitHubConnectorPage() {
  return <PageContainer><div className="elite-specialist-page elite-connector-page">
    <LiveResourceList queryKey={['repos', 'live']} fetcher={() => api.getRepos()} listKeys={['repos', 'repositories', 'items', 'data', 'results']} title="Authoritative repository records" columns={['Repository / id', 'Status']} emptyHint="The backend returned no repository records. No sample repositories or CI success badges are inserted."/>
    <div className="mt-4"><GitHubHeader/></div>
    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"><GitHubStats/></div>
    <BentoGrid><BentoItem span="hero"><CIPipelineStatus/></BentoItem></BentoGrid>
  </div></PageContainer>;
}
export default GitHubConnectorPage;
