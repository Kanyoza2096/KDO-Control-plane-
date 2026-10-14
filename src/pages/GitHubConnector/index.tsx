import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { GitHubHeader } from './GitHubHeader';
import { GitHubStats } from './GitHubStats';
import { RepoList } from './RepoList';
import { CIPipelineStatus } from './CIPipelineStatus';
import { Repo } from './types';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function GitHubConnectorPage() {
  const { showToast } = useStore();
  const [repos] = useState<Repo[]>([]);

  const handleSync = () => {
    showToast('Repository synchronization is not exposed by the backend contract yet. No local state was changed.');
  };

  return (
    <PageContainer>
      <div className="elite-specialist-page elite-connector-page">

      <LiveResourceList
        queryKey={['repos', 'live']}
        fetcher={() => api.getRepos()}
        listKeys={['repos','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <GitHubHeader onSync={handleSync} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GitHubStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <RepoList repos={repos} />
        </BentoItem>

        <BentoItem span="tall-3">
          <CIPipelineStatus />
        </BentoItem>
      </BentoGrid>
      </div>
    </PageContainer>
  );
}