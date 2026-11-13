import { StatCard } from '../../components/ui/StatCard';
import { Activity, Lock, Globe, GitBranch } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { useMemo } from 'react';
import { normalizeGitHubRepoResponse } from './repoContract';

/** Pure projector — metrics are derived only from the GitHub repository contract. */
export function GitHubStats() {
  const query = useBackendQuery(['repos', 'live'], () => api.getRepos(), { refetchInterval: 60_000 });
  const normalized = useMemo(() => normalizeGitHubRepoResponse(query.data), [query.data]);
  const hasAuthoritativeCollection = normalized.recordsAvailable && !normalized.responseFailed;
  const repos = hasAuthoritativeCollection ? normalized.repositories : [];
  const privateCount = repos.filter((repo) => repo.private).length;
  const publicCount = repos.length - privateCount;
  const tokenLabel = !hasAuthoritativeCollection || normalized.tokenConfigured === null
    ? '—'
    : normalized.tokenConfigured
      ? 'yes'
      : 'no';
  const provenance = normalized.mock
    ? 'sample preview'
    : normalized.responseFailed
      ? 'backend error'
      : normalized.recordsAvailable
        ? 'GitHub API'
        : 'contract unknown';

  const cards = [
    { label: 'Repositories', value: hasAuthoritativeCollection ? repos.length : '—', icon: <GitBranch className="w-4 h-4 text-cyan-400" /> },
    { label: 'Private', value: hasAuthoritativeCollection ? privateCount : '—', icon: <Lock className="w-4 h-4 text-cyan-400" /> },
    { label: 'Public', value: hasAuthoritativeCollection ? publicCount : '—', icon: <Globe className="w-4 h-4 text-cyan-400" /> },
    { label: 'GitHub token', value: tokenLabel, icon: <Activity className="w-4 h-4 text-cyan-400" /> },
  ];

  return (
    <>
      {cards.map((card) => (
        <StatCard
          key={card.label}
          label={card.label}
          value={query.isLoading || query.isError ? '—' : card.value}
          delta={query.isError ? 'backend unreachable' : query.isLoading ? 'loading' : provenance}
          deltaType="neutral"
          icon={card.icon}
          live={!query.isError && !query.isLoading && hasAuthoritativeCollection && !normalized.mock}
        />
      ))}
    </>
  );
}
