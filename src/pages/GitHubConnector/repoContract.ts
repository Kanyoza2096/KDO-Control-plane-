export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  description: string | null;
  language: string | null;
  default_branch: string;
  stargazers_count: number;
  open_issues_count: number;
  pushed_at?: string;
  updated_at?: string;
  owner?: { login?: string; avatar_url?: string };
  permissions?: { admin?: boolean; maintain?: boolean; push?: boolean; pull?: boolean };
}

export interface GitHubRepoPayload {
  ok?: boolean;
  mock?: boolean;
  source?: string;
  repositories?: GitHubRepository[];
  repos?: GitHubRepository[];
  count?: number;
  token_configured?: boolean;
  configured?: boolean;
  message?: string;
  error?: string;
  data?: unknown;
  [key: string]: unknown;
}

function isGitHubRepositoryUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && url.hostname === 'github.com'
      && !url.username
      && !url.password
      && !url.port
      && url.pathname.split('/').filter(Boolean).length === 2
      && !url.search
      && !url.hash;
  } catch {
    return false;
  }
}

export function normalizeGitHubRepoResponse(input: unknown) {
  const root = input && typeof input === 'object' ? input as Record<string, any> : {};
  const payload = root.data && typeof root.data === 'object' && !Array.isArray(root.data)
    ? root.data as Record<string, any>
    : root;

  const mock = payload.mock === true;
  const collection = Array.isArray(input) ? input
    : Array.isArray(payload.repositories) ? payload.repositories
      : Array.isArray(payload.repos) ? payload.repos
        : Array.isArray(payload.data?.repositories) ? payload.data.repositories
          : Array.isArray(payload.data?.repos) ? payload.data.repos
            : Array.isArray(payload.data) ? payload.data
              : null;

  const recordsAvailable = !mock && Array.isArray(collection) && collection.every((repo) =>
    repo && typeof repo === 'object' && !Array.isArray(repo)
      && typeof repo.id === 'number'
      && typeof repo.name === 'string'
      && typeof repo.full_name === 'string'
      && typeof repo.private === 'boolean'
      && typeof repo.default_branch === 'string'
      && isGitHubRepositoryUrl(repo.html_url)
  );
  const repositories: GitHubRepository[] = recordsAvailable && Array.isArray(collection) ? collection as GitHubRepository[] : [];
  const error = typeof payload.error === 'string' ? payload.error : undefined;
  const tokenConfigured = typeof payload.token_configured === 'boolean'
    ? payload.token_configured
    : typeof payload.configured === 'boolean'
      ? payload.configured
      : mock
        ? false
        : payload.mock === false
          ? true
          : null;

  return {
    payload,
    repositories,
    recordsAvailable,
    responseFailed: payload.ok === false || Boolean(error),
    mock,
    source: typeof payload.source === 'string'
      ? payload.source
      : mock
        ? 'synthetic response rejected'
        : payload.mock === false
          ? 'GitHub API'
          : 'unknown',
    tokenConfigured,
    message: typeof payload.message === 'string' ? payload.message : mock ? 'Synthetic repository data is blocked. Configure a GitHub token to load live repository inventory.' : undefined,
    error,
  };
}
