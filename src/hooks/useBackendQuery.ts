import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { useStore } from '../store/useStore';

/**
 * Standard query wrapper for pure-projector pages.
 * Uses the shared apiClient pattern; surfaces loading/error clearly.
 */
export function useBackendQuery<T = any>(
  key: string | readonly unknown[],
  fetcher: () => Promise<T>,
  options?: Omit<UseQueryOptions<T, Error>, 'queryKey' | 'queryFn'>
) {
  const isAuthenticated = useStore((s) => s.isAuthenticated);
  const masterToken = useStore((s) => s.masterToken);

  return useQuery<T, Error>({
    queryKey: Array.isArray(key) ? key : [key],
    queryFn: fetcher,
    enabled: isAuthenticated && (options?.enabled !== false),
    retry: 1,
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
