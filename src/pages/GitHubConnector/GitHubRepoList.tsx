import { useMemo, useState } from 'react';
import { ExternalLink, GitBranch, Lock, Globe, Star, AlertCircle } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { normalizeGitHubRepoResponse, type GitHubRepoPayload, type GitHubRepository } from './repoContract';


function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const diff = Date.now() - then;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function languageColor(lang: string | null): string {
  if (!lang) return 'bg-slate-500';
  const colors: Record<string, string> = {
    TypeScript: 'bg-blue-500',
    JavaScript: 'bg-yellow-500',
    Python: 'bg-emerald-500',
    Rust: 'bg-orange-600',
    Go: 'bg-cyan-500',
    Java: 'bg-red-500',
    Ruby: 'bg-rose-500',
    PHP: 'bg-violet-500',
    'C++': 'bg-pink-500',
    C: 'bg-slate-500',
    HTML: 'bg-orange-500',
    CSS: 'bg-blue-400',
    Shell: 'bg-green-600',
    Dockerfile: 'bg-sky-500',
    Vue: 'bg-emerald-400',
    Svelte: 'bg-orange-500',
  };
  return colors[lang] || 'bg-slate-500';
}

export function GitHubRepoList() {
  const query = useBackendQuery<GitHubRepoPayload>(['repos', 'live'], () => api.getRepos(), { refetchInterval: 60_000 });
  const normalized = useMemo(() => normalizeGitHubRepoResponse(query.data), [query.data]);
  const hasAuthoritativeCollection = normalized.recordsAvailable && !normalized.responseFailed;
  const repos: GitHubRepository[] = hasAuthoritativeCollection ? normalized.repositories : [];
  const [repoSearch, setRepoSearch] = useState('');
  const [visibility, setVisibility] = useState<'all' | 'public' | 'private'>('all');
  const filteredRepos = useMemo(() => repos.filter((repo) => {
    const q = repoSearch.trim().toLowerCase();
    const matchesQuery = !q || [repo.name, repo.full_name, repo.description ?? '', repo.language ?? '', repo.owner?.login ?? ''].join(' ').toLowerCase().includes(q);
    const matchesVisibility = visibility === 'all' || (visibility === 'private' ? repo.private : !repo.private);
    return matchesQuery && matchesVisibility;
  }), [repos, repoSearch, visibility]);
  const message = normalized.message;
  const error = normalized.error;
  const source = normalized.source;
  const responseError = normalized.responseFailed;
  const responseUnavailable = !normalized.recordsAvailable && !responseError;

  const { privateCount, publicCount } = useMemo(() => {
    let priv = 0, pub = 0;
    for (const r of repos) {
      if (r.private) priv++;
      else pub++;
    }
    return { privateCount: priv, publicCount: pub };
  }, [repos]);

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-5">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300">
            <GitBranch className="h-4 w-4" />
            {normalized.mock ? 'SAMPLE REPOSITORY PREVIEW' : hasAuthoritativeCollection ? 'LIVE REPOSITORY INVENTORY' : 'GITHUB REPOSITORY INVENTORY'}
          </div>
          <h2 className="mt-1 text-lg font-semibold text-white">
            {repos.length} {repos.length === 1 ? 'repository' : 'repositories'}
            {filteredRepos.length > 0 && (
              <span className="ml-2 text-xs font-normal text-slate-500">
                {publicCount} public · {privateCount} private
              </span>
            )}
          </h2>
        </div>
        <div className="text-[10px] font-mono uppercase tracking-[.12em] text-slate-500">
          source: <span className="text-slate-300">{source}</span>
          {normalized.tokenConfigured !== null && <span className={normalized.tokenConfigured ? 'ml-2 text-emerald-300' : 'ml-2 text-amber-300'}>· token {normalized.tokenConfigured ? 'configured' : 'not configured'}</span>}
        </div>
      </header>

      {normalized.mock && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Preview records only — the GitHub token is not configured. These sample repositories are not live GitHub inventory.</span>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input value={repoSearch} onChange={(e) => setRepoSearch(e.target.value)} placeholder="Search repositories, owners, languages…" aria-label="Search repositories" className="min-h-10 flex-1 rounded-xl border border-white/10 bg-slate-950/60 px-3 text-xs text-slate-200 placeholder:text-slate-500" />
        <select value={visibility} onChange={(e) => setVisibility(e.target.value as 'all' | 'public' | 'private')} aria-label="Filter repository visibility" className="min-h-10 rounded-xl border border-white/10 bg-slate-950/60 px-3 text-xs text-slate-200">
          <option value="all">All visibility</option><option value="private">Private only</option><option value="public">Public only</option>
        </select>
        <span className="text-[10px] font-mono text-slate-500">{filteredRepos.length} / {repos.length} shown</span>
        <button type="button" onClick={() => void query.refetch()} disabled={query.isFetching} className="min-h-10 rounded-xl border border-white/10 px-3 text-xs text-slate-300 hover:border-cyan-400/30 disabled:opacity-50">Refresh</button>
      </div>

      {query.isLoading && (
        <div className="mt-6 text-center text-sm text-slate-500">Loading repositories…</div>
      )}

      {query.isError && (
        <div className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/[0.06] p-3 text-sm text-rose-300">
          {query.error?.message || 'Failed to load repositories'}
        </div>
      )}

      {!query.isLoading && !query.isError && responseError && (
        <div className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/[0.06] p-3 text-sm text-rose-300">
          {error || message || 'GitHub did not return repository records.'}
        </div>
      )}

      {!query.isLoading && !query.isError && responseUnavailable && (
        <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-4 text-sm text-amber-200">
          <div className="font-medium">Repository response shape unavailable</div>
          <div className="mt-1 text-xs text-amber-300/80">The connector responded without a recognised repositories collection. This is not being reported as an empty inventory.</div>
        </div>
      )}

      {!query.isLoading && !query.isError && hasAuthoritativeCollection && repos.length === 0 && (
        <div className="mt-6 rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-4 text-sm text-amber-200">
          <div className="font-medium">{message || 'No repositories returned by GitHub.'}</div>
          {error && <div className="mt-1 text-xs text-amber-300/80">{error}</div>}
          {!message && !error && <div className="mt-1 text-xs text-amber-300/80">The connector returned a valid, empty repository collection.</div>}
        </div>
      )}

      {repos.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredRepos.map((repo) => (
            <a
              key={repo.id}
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-white/[0.07] bg-black/20 p-3 transition hover:border-cyan-400/20 hover:bg-cyan-400/[0.02] focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 truncate text-sm font-medium text-slate-100 group-hover:text-cyan-300">
                    <span className="truncate">{repo.name}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-100" />
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-500">
                    {repo.owner?.login ?? repo.full_name.split('/')[0] ?? 'unknown'} / {repo.default_branch}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {repo.private ? (
                    <span className="flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-2 py-0.5 text-[9px] uppercase text-amber-300">
                      <Lock className="h-2.5 w-2.5" /> Private
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2 py-0.5 text-[9px] uppercase text-emerald-300">
                      <Globe className="h-2.5 w-2.5" /> Public
                    </span>
                  )}
                </div>
              </div>

              {repo.description && (
                <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-slate-400">
                  {repo.description}
                </p>
              )}

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.05] pt-2 text-[10px] text-slate-500">
                <div className="flex items-center gap-3">
                  {repo.language && (
                    <span className="flex items-center gap-1">
                      <span className={`h-2 w-2 rounded-full ${languageColor(repo.language)}`} />
                      {repo.language}
                    </span>
                  )}
                  {repo.stargazers_count > 0 && (
                    <span className="flex items-center gap-0.5">
                      <Star className="h-2.5 w-2.5" />
                      {repo.stargazers_count}
                    </span>
                  )}
                  {repo.open_issues_count > 0 && (
                    <span className="flex items-center gap-0.5">
                      <AlertCircle className="h-2.5 w-2.5" />
                      {repo.open_issues_count}
                    </span>
                  )}
                </div>
                <span title={repo.pushed_at ?? repo.updated_at}>
                  updated {timeAgo(repo.pushed_at ?? repo.updated_at)}
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
      {!query.isLoading && !query.isError && repos.length > 0 && filteredRepos.length === 0 && (
        <div className="mt-5 rounded-xl border border-white/10 bg-black/15 p-5 text-center text-xs text-slate-400">No repositories match the current search and visibility filters.</div>
      )}
    </section>
  );
}
