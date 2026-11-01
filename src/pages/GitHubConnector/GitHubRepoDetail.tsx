import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronRight, Folder, FileText, ArrowLeft, ExternalLink,
  Lock, Globe, Star, GitBranch, Home, Loader2, AlertCircle,
} from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { PageContainer } from '../../components/layout/PageContainer';

interface RepoEntry {
  name: string;
  path: string;
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  size: number;
  sha: string;
  html_url: string;
}

interface RepoDetail {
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
  pushed_at: string;
}

function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function GitHubRepoDetail() {
  const { owner, repo } = useParams<{ owner: string; repo: string }>();
  const navigate = useNavigate();
  const [currentPath, setCurrentPath] = useState<string>('');

  useEffect(() => {
    setCurrentPath('');
  }, [owner, repo]);

  const repoQuery = useBackendQuery<{ ok: boolean; repo: RepoDetail; source: string }>(
    ['github', 'repo', owner, repo],
    () => api.getRepoDetail(owner!, repo!),
    { enabled: Boolean(owner && repo) }
  );

  const contentsQuery = useBackendQuery<{
    ok: boolean;
    path: string;
    type: 'directory' | 'file';
    entries?: RepoEntry[];
    count?: number;
    source: string;
    error?: string;
    message?: string;
  }>(
    ['github', 'contents', owner, repo, currentPath],
    () => api.getRepoContents(owner!, repo!, currentPath),
    { enabled: Boolean(owner && repo) }
  );

  const repoData = repoQuery.data?.repo;
  const entries = contentsQuery.data?.entries ?? [];

  const breadcrumbs = useMemo(() => {
    const parts = currentPath.split('/').filter(Boolean);
    const crumbs = [{ label: repo ?? '', path: '' }];
    let accumulated = '';
    for (const part of parts) {
      accumulated = accumulated ? `${accumulated}/${part}` : part;
      crumbs.push({ label: part, path: accumulated });
    }
    return crumbs;
  }, [currentPath, repo]);

  const navigateInto = (entry: RepoEntry) => {
    if (entry.type === 'dir') {
      setCurrentPath(entry.path);
    } else {
      // File click → could open a viewer (future), for now open on GitHub
      window.open(entry.html_url, '_blank', 'noopener,noreferrer');
    }
  };

  if (repoQuery.isLoading) {
    return (
      <PageContainer>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading repository…
        </div>
      </PageContainer>
    );
  }

  if (repoQuery.isError || !repoData) {
    return (
      <PageContainer>
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/[0.06] p-4 text-sm text-rose-300">
          {repoQuery.error?.message || 'Repository not found or unreachable'}
          <button onClick={() => navigate('/github')} className="mt-2 text-xs underline">
            ← Back to GitHub
          </button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="space-y-4">
        {/* Header */}
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <button onClick={() => navigate('/github')}
                className="mb-2 flex items-center gap-1 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300 hover:text-cyan-200">
                <ArrowLeft className="h-3 w-3" /> GitHub
              </button>
              <div className="flex items-center gap-2">
                <h1 className="truncate text-xl font-semibold text-white">{repoData.name}</h1>
                {repoData.private ? (
                  <span className="flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-2 py-0.5 text-[9px] uppercase text-amber-300">
                    <Lock className="h-2.5 w-2.5" /> Private
                  </span>
                ) : (
                  <span className="flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2 py-0.5 text-[9px] uppercase text-emerald-300">
                    <Globe className="h-2.5 w-2.5" /> Public
                  </span>
                )}
              </div>
              {repoData.description && (
                <p className="mt-1 text-sm text-slate-400">{repoData.description}</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                {repoData.language && <span className="flex items-center gap-1"><GitBranch className="h-3 w-3" />{repoData.language}</span>}
                <span className="flex items-center gap-1"><Star className="h-3 w-3" />{repoData.stargazers_count}</span>
                <span>{repoData.open_issues_count} open issues</span>
                <span className="font-mono">{repoData.default_branch}</span>
              </div>
            </div>
            <a href={repoData.html_url} target="_blank" rel="noopener noreferrer"
              className="flex shrink-0 items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-[11px] text-slate-300 hover:border-cyan-300/20 hover:text-cyan-300">
              <ExternalLink className="h-3 w-3" /> Open on GitHub
            </a>
          </div>
        </div>

        {/* Breadcrumbs */}
        <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono text-slate-500">
          <Home className="h-3 w-3" />
          {breadcrumbs.map((crumb, i) => (
            <span key={crumb.path} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3 w-3" />}
              <button
                onClick={() => setCurrentPath(crumb.path)}
                className={i === breadcrumbs.length - 1 ? 'text-slate-200' : 'hover:text-cyan-300'}
              >
                {crumb.label}
              </button>
            </span>
          ))}
        </div>

        {/* Contents */}
        {contentsQuery.isLoading && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading contents…
          </div>
        )}

        {contentsQuery.isError && (
          <div className="rounded-lg border border-rose-500/20 bg-rose-500/[0.06] p-3 text-sm text-rose-300">
            {contentsQuery.error?.message || 'Failed to load contents'}
          </div>
        )}

        {!contentsQuery.isLoading && !contentsQuery.isError && entries.length === 0 && (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-3 text-sm text-amber-200">
            {contentsQuery.data?.message || 'This directory is empty.'}
          </div>
        )}

        {entries.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                <tr className="text-[10px] font-mono uppercase tracking-[.15em] text-slate-500">
                  <th className="px-4 py-2 font-normal">Name</th>
                  <th className="px-4 py-2 font-normal">Type</th>
                  <th className="px-4 py-2 text-right font-normal">Size</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr
                    key={entry.path}
                    onClick={() => navigateInto(entry)}
                    className="cursor-pointer border-b border-white/[0.03] transition hover:bg-cyan-400/[0.02]"
                  >
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        {entry.type === 'dir' ? (
                          <Folder className="h-4 w-4 shrink-0 text-cyan-400" />
                        ) : (
                          <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                        )}
                        <span className={entry.type === 'dir' ? 'text-cyan-300' : 'text-slate-200'}>
                          {entry.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-[11px] text-slate-500">{entry.type}</td>
                    <td className="px-4 py-2 text-right text-[11px] text-slate-500">
                      {entry.type === 'file' ? formatBytes(entry.size) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {contentsQuery.data?.error && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-3 text-[11px] text-amber-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{contentsQuery.data.message || contentsQuery.data.error}</span>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
