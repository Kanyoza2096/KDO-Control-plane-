import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, GitBranch, Star, GitPullRequest, CircleDot, FolderOpen, RefreshCw } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

interface RepoSummary {
  id?: number;
  full_name: string;
  name: string;
  private: boolean;
  html_url: string;
  description: string | null;
  language: string | null;
  default_branch: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  updated_at?: string;
}

export function GitHubRepoDetail() {
  const { owner, repo } = useParams<{ owner: string; repo: string }>();
  const navigate = useNavigate();
  const reposQuery = useBackendQuery<{ ok: boolean; repositories?: RepoSummary[] }>(
    ['github', 'repos'],
    () => api.getRepos(),
  );
  const pullsQuery = useBackendQuery<{ ok: boolean; pull_requests?: any[] }>(
    ['github', 'pulls', owner, repo],
    () => api.getGitHubRepoPullRequests(owner!, repo!),
    { enabled: Boolean(owner && repo) },
  );
  const issuesQuery = useBackendQuery<{ ok: boolean; issues?: any[] }>(
    ['github', 'issues', owner, repo],
    () => api.getGitHubRepoIssues(owner!, repo!),
    { enabled: Boolean(owner && repo) },
  );

  const repositories = reposQuery.data?.repositories ?? [];
  const repoData = useMemo(() => {
    const fullName = `${owner || ''}/${repo || ''}`.toLowerCase();
    return repositories.find((item) => String(item.full_name || '').toLowerCase() === fullName) ?? null;
  }, [repositories, owner, repo]);
  const pullRequests = pullsQuery.data?.pull_requests ?? [];
  const issues = issuesQuery.data?.issues ?? [];

  if (reposQuery.isLoading && !reposQuery.data) {
    return <PageContainer><AwaitingTelemetry label="Loading connected GitHub repository inventory…" /></PageContainer>;
  }

  if (reposQuery.isError && !reposQuery.data) {
    return <PageContainer><div className="rounded-2xl border border-rose-400/20 bg-rose-400/[.04] p-4 text-sm text-rose-200">{reposQuery.error?.message || 'GitHub repository inventory is unavailable.'}<button onClick={() => navigate('/github')} className="mt-3 block text-xs underline">← Back to GitHub</button></div></PageContainer>;
  }

  if (!repoData) {
    return <PageContainer><div className="rounded-2xl border border-amber-300/20 bg-amber-300/[.04] p-4 text-sm text-amber-100">This repository is not present in the connected GitHub repository inventory. No repository detail or file-content endpoint is assumed.<button onClick={() => navigate('/github')} className="mt-3 block text-xs underline">← Back to GitHub</button></div></PageContainer>;
  }

  return (
    <PageContainer>
      <div className="space-y-4">
        <header className="rounded-3xl border border-white/[.08] bg-[radial-gradient(ellipse_at_top_right,rgba(34,211,238,0.10),transparent_45%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(7,12,24,0.98))] p-5">
          <button onClick={() => navigate('/github')} className="mb-3 inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-cyan-300 hover:text-cyan-200"><ArrowLeft className="h-3.5 w-3.5"/> GitHub connector</button>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><h1 className="break-all text-xl font-semibold text-white">{repoData.full_name}</h1><Badge variant={repoData.private ? 'warning' : 'success'}>{repoData.private ? 'PRIVATE' : 'PUBLIC'}</Badge></div>
              {repoData.description && <p className="mt-2 max-w-3xl text-sm text-slate-400">{repoData.description}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                {repoData.language && <span className="inline-flex items-center gap-1"><GitBranch className="h-3.5 w-3.5"/>{repoData.language}</span>}
                <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5"/>{repoData.stargazers_count ?? '—'}</span>
                <span>{repoData.open_issues_count ?? '—'} open issues</span>
                <span className="font-mono">Default: {repoData.default_branch || 'not reported'}</span>
              </div>
            </div>
            <a href={repoData.html_url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/[.05] px-3 py-2 text-xs text-cyan-100 hover:bg-cyan-300/[.10]"><ExternalLink className="h-3.5 w-3.5"/> Open on GitHub</a>
          </div>
          {reposQuery.isError && <div role="status" className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/[.04] p-2 text-[10px] text-amber-100">Repository inventory refresh failed. Showing the last successful repository summary; it may be stale.</div>}
        </header>

        <BentoGrid aria-label="GitHub repository activity">
          <BentoItem span="stat"><Card variant="glass" className="h-full p-4"><div className="text-[10px] uppercase tracking-wider text-slate-500">Stars</div><div className="mt-2 text-2xl font-semibold text-white tabular-nums">{repoData.stargazers_count ?? '—'}</div><div className="mt-1 text-[10px] text-slate-500">Repository inventory snapshot</div></Card></BentoItem>
          <BentoItem span="stat"><Card variant="glass" className="h-full p-4"><div className="text-[10px] uppercase tracking-wider text-slate-500">Forks</div><div className="mt-2 text-2xl font-semibold text-white tabular-nums">{repoData.forks_count ?? '—'}</div><div className="mt-1 text-[10px] text-slate-500">Repository inventory snapshot</div></Card></BentoItem>
          <BentoItem span="stat"><Card variant="glass" className="h-full p-4"><div className="text-[10px] uppercase tracking-wider text-slate-500">Open issues</div><div className="mt-2 text-2xl font-semibold text-white tabular-nums">{repoData.open_issues_count ?? '—'}</div><div className="mt-1 text-[10px] text-slate-500">Repository inventory snapshot</div></Card></BentoItem>
          <BentoItem span="wide-2">
            <Card variant="glass" className="h-full p-4">
              <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200"><GitPullRequest className="h-4 w-4 text-cyan-300"/> Pull requests</h2><Badge variant={pullsQuery.isError ? (pullRequests.length ? 'warning' : 'error') : 'secondary'}>{pullsQuery.isError ? (pullRequests.length ? 'STALE' : 'UNAVAILABLE') : pullRequests.length}</Badge></div>
              {pullsQuery.isLoading && !pullRequests.length ? <AwaitingTelemetry label="Loading pull requests…" className="mt-3"/> : pullsQuery.isError && !pullRequests.length ? <AwaitingTelemetry error={pullsQuery.error?.message || 'Pull-request inventory unavailable'} className="mt-3"/> : pullRequests.length ? <div className="mt-3 space-y-2">{pullRequests.slice(0,8).map((item: any) => <div key={item.id ?? item.number} className="rounded-xl border border-white/[.06] bg-slate-950/40 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><a href={item.html_url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-slate-100 hover:text-cyan-200">#{item.number} {item.title}</a><Badge variant={item.state === 'open' ? 'success' : 'secondary'}>{String(item.state || 'unknown').toUpperCase()}</Badge></div><div className="mt-1 text-[10px] text-slate-500">{item.head?.ref || 'branch unknown'} → {item.base?.ref || 'base unknown'}</div></div>)}</div> : <p className="mt-3 text-xs text-slate-500">No pull requests returned for this repository.</p>}
              {pullsQuery.isError && pullRequests.length > 0 && <p className="mt-2 text-[10px] text-amber-200">Refresh failed; the previous pull-request snapshot may be stale.</p>}
            </Card>
          </BentoItem>
          <BentoItem span="wide-2">
            <Card variant="glass" className="h-full p-4">
              <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200"><CircleDot className="h-4 w-4 text-violet-300"/> Issues</h2><Badge variant={issuesQuery.isError ? (issues.length ? 'warning' : 'error') : 'secondary'}>{issuesQuery.isError ? (issues.length ? 'STALE' : 'UNAVAILABLE') : issues.length}</Badge></div>
              {issuesQuery.isLoading && !issues.length ? <AwaitingTelemetry label="Loading issues…" className="mt-3"/> : issuesQuery.isError && !issues.length ? <AwaitingTelemetry error={issuesQuery.error?.message || 'Issue inventory unavailable'} className="mt-3"/> : issues.length ? <div className="mt-3 space-y-2">{issues.slice(0,8).map((item: any) => <div key={item.id ?? item.number} className="rounded-xl border border-white/[.06] bg-slate-950/40 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><a href={item.html_url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-slate-100 hover:text-cyan-200">#{item.number} {item.title}</a><Badge variant={item.state === 'open' ? 'warning' : 'secondary'}>{String(item.state || 'unknown').toUpperCase()}</Badge></div><div className="mt-1 text-[10px] text-slate-500">{item.comments ?? 0} comments · {item.user?.login || 'author unknown'}</div></div>)}</div> : <p className="mt-3 text-xs text-slate-500">No issues returned for this repository.</p>}
              {issuesQuery.isError && issues.length > 0 && <p className="mt-2 text-[10px] text-amber-200">Refresh failed; the previous issue snapshot may be stale.</p>}
            </Card>
          </BentoItem>
          <BentoItem span="wide-2">
            <Card variant="glass" className="h-full p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200"><FolderOpen className="h-4 w-4 text-amber-300"/> Source browser</div>
              <p className="mt-2 text-sm leading-6 text-slate-400">The connected GitHub API contract exposes repository inventory, pull requests and issues, but does not expose repository detail or file-content reads. Browse source files on GitHub instead of showing a simulated in-app tree.</p>
              <a href={repoData.html_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 hover:bg-white/[.04]"><ExternalLink className="h-3.5 w-3.5"/> Browse repository on GitHub</a>
            </Card>
          </BentoItem>
        </BentoGrid>
      </div>
    </PageContainer>
  );
}
