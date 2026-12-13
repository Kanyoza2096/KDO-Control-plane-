import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { useStore } from '../store/useStore';
import { classifyApiFailure } from '../lib/apiFailure';

/**
 * Standard query wrapper for pure-projector pages.
 * Workspace-scoped cache keys prevent one workspace's observations from
 * being rendered in another workspace after an authoritative session change.
 */
export function useBackendQuery<T = any>(
  key: string | readonly unknown[],
  fetcher: () => Promise<T>,
  options?: Omit<UseQueryOptions<T, Error>, 'queryKey' | 'queryFn'>
) {
  const isAuthenticated = useStore((s) => s.isAuthenticated);
  const workspaceId = useStore((s) => s.workspaceId);
  const queryClient = useQueryClient();
  const previousWorkspace = useRef(workspaceId || null);
  const baseKey: readonly unknown[] = typeof key === 'string' ? [key] : key;
  // Keep the caller's key prefix first so existing prefix invalidations still work.
  const queryKey = [...baseKey, '__workspace', workspaceId || '__unbound__'] as const;

  useEffect(() => {
    const previous = previousWorkspace.current;
    const current = workspaceId || null;

    if (previous && previous !== current) {
      queryClient.removeQueries({
        predicate: (query) =>
          query.queryKey[query.queryKey.length - 2] === '__workspace' &&
          query.queryKey[query.queryKey.length - 1] === previous,
      });
    }

    previousWorkspace.current = current;
  }, [workspaceId, queryClient]);

  return useQuery<T, Error>({
    queryKey,
    queryFn: fetcher,
    enabled: isAuthenticated && (options?.enabled !== false),
    // Authorization and request-context failures are deterministic; retrying
    // them cannot help. Connectivity failures may be transient.
    retry: (failureCount, error) => failureCount < 1 && classifyApiFailure(error).retryable,
    staleTime: 8_000,
    refetchInterval: options?.refetchInterval ?? 15_000,
    ...options,
  });
}

/** Extract a numeric metric; returns null if absent (UI shows —). */
export function metricNum(...candidates: unknown[]): number | null {
  for (const c of candidates) {
    if (typeof c === 'number' && !Number.isNaN(c)) return c;
    if (typeof c === 'string' && c.trim() !== '' && !Number.isNaN(Number(c))) return Number(c);
  }
  return null;
}
