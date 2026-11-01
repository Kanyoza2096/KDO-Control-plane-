import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { GitHubHeader } from './GitHubHeader';
import { GitHubStats } from './GitHubStats';
import { CIPipelineStatus } from './CIPipelineStatus';
import { GitHubRepoList } from '../../components/github/GitHubRepoList';

export function GitHubConnectorPage() {
  return (
    <PageContainer>
      <div className="elite-specialist-page elite-connector-page">
        <GitHubRepoList />
        <div className="mt-4"><GitHubHeader /></div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GitHubStats />
        </div>
        <BentoGrid>
          <BentoItem span="hero"><CIPipelineStatus /></BentoItem>
        </BentoGrid>
      </div>
    </PageContainer>
  );
}
export default GitHubConnectorPage;
