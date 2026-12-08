import { useMemo } from 'react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { normalizePost } from '../../pages/Posts/types';
import type { BrandSchedulerStatus } from './BrandSchedulerCard';
import {
  asCalendarList,
  parseAdvisoryWindows,
  type CalendarLayerState,
  type SchedulerCalendarEvent,
} from '../../lib/schedulerCalendar';
import { SchedulerCalendarView } from './SchedulerCalendarView';

export interface SchedulerCalendarProps {
  brands: BrandSchedulerStatus[];
  scheduleState: CalendarLayerState;
  scheduleObservedAt: number | null;
  scheduleError?: string | null;
  previewEvents?: SchedulerCalendarEvent[];
}

export { SchedulerCalendarView, CalendarEventChip, ScheduleDetailDrawer } from './SchedulerCalendarView';
export type { SchedulerCalendarViewProps } from './SchedulerCalendarView';

export function SchedulerCalendar({
  brands,
  scheduleState,
  scheduleObservedAt,
  scheduleError,
  previewEvents,
}: SchedulerCalendarProps) {
  const workspaceId = useStore((s) => s.workspaceId);
  const showToast = useStore((s) => s.showToast);
  const postsQuery = useBackendQuery(['scheduler', 'calendar', 'posts'], () => api.getPosts(), {
    enabled: Boolean(workspaceId),
    refetchInterval: 30_000,
  });
  const optimalQuery = useBackendQuery(
    ['scheduler', 'calendar', 'optimal-times'],
    () => api.getOptimalPostingTimes(),
    { enabled: Boolean(workspaceId), refetchInterval: 60_000 },
  );

  const rawPosts = useMemo(
    () => asCalendarList(postsQuery.data, ['posts', 'items', 'data']),
    [postsQuery.data],
  );
  const posts = useMemo(
    () => (rawPosts ? rawPosts.map((row, index) => normalizePost(row, index)).filter((post) => post.id !== 'UNKNOWN') : null),
    [rawPosts],
  );
  const rawOptimal = useMemo(
    () => asCalendarList(optimalQuery.data, ['items', 'data', 'slots', 'cells', 'times', 'windows']),
    [optimalQuery.data],
  );
  const optimalWindows = useMemo(() => parseAdvisoryWindows(optimalQuery.data), [optimalQuery.data]);

  const postsState: CalendarLayerState = !workspaceId
    ? 'UNBOUND'
    : postsQuery.isLoading && posts == null
      ? 'LOADING'
      : postsQuery.isError && posts == null
        ? 'ERROR'
        : postsQuery.isError && posts != null
          ? 'STALE'
          : posts == null
            ? 'UNAVAILABLE'
            : posts.length
              ? 'OBSERVED'
              : 'EMPTY';

  const optimalState: CalendarLayerState = !workspaceId
    ? 'UNBOUND'
    : optimalQuery.isLoading && rawOptimal == null
      ? 'LOADING'
      : optimalQuery.isError
        ? 'UNAVAILABLE'
        : rawOptimal == null
          ? 'UNAVAILABLE'
          : rawOptimal.length === 0
            ? 'EMPTY'
            : optimalWindows.length === 0
              ? 'UNAVAILABLE'
              : 'OBSERVED';

  return (
    <SchedulerCalendarView
      brands={brands}
      scheduleState={scheduleState}
      scheduleObservedAt={scheduleObservedAt}
      scheduleError={scheduleError}
      posts={posts}
      postsState={postsState}
      postsObservedAt={postsQuery.dataUpdatedAt || null}
      postsError={postsQuery.error?.message || null}
      optimalWindows={optimalWindows}
      optimalState={optimalState}
      optimalObservedAt={optimalQuery.dataUpdatedAt || null}
      optimalError={optimalQuery.error?.message || null}
      workspaceId={workspaceId}
      previewEvents={previewEvents}
      onExported={showToast}
    />
  );
}
