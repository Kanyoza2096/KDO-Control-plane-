import { useMemo } from 'react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { CONTROL_COMMANDS } from '../../lib/controlPlaneCommands';
import {
  asCalendarList,
  parseAdvisoryWindows,
  type CalendarLayerState,
  type SchedulerCalendarEvent,
} from '../../lib/schedulerCalendar';
import type { BrandSchedulerStatus } from './BrandSchedulerCard';
import { ScheduleComposer } from './ScheduleComposer';

export interface ScheduleComposerPanelProps {
  brands: BrandSchedulerStatus[];
  scheduleState: CalendarLayerState;
  scheduleObservedAt: number | null;
  scheduleError?: string | null;
  onPreviewChange: (event: SchedulerCalendarEvent | null) => void;
  onClose: () => void;
}

export function ScheduleComposerPanel({
  brands,
  scheduleState,
  scheduleObservedAt,
  scheduleError,
  onPreviewChange,
  onClose,
}: ScheduleComposerPanelProps) {
  const workspaceId = useStore((state) => state.workspaceId);
  const optimalQuery = useBackendQuery(
    ['scheduler', 'calendar', 'optimal-times'],
    () => api.getOptimalPostingTimes(),
    { enabled: Boolean(workspaceId) },
  );
  const rawOptimal = useMemo(
    () => asCalendarList(optimalQuery.data, ['items', 'data', 'slots', 'cells', 'times', 'windows']),
    [optimalQuery.data],
  );
  const optimalWindows = useMemo(() => parseAdvisoryWindows(optimalQuery.data), [optimalQuery.data]);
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
    <ScheduleComposer
      brands={brands}
      scheduleState={scheduleState}
      scheduleObservedAt={scheduleObservedAt}
      scheduleError={scheduleError}
      optimalWindows={optimalWindows}
      optimalState={optimalState}
      optimalObservedAt={optimalQuery.dataUpdatedAt || null}
      optimalError={optimalQuery.error?.message || null}
      onPreviewChange={onPreviewChange}
      onClose={onClose}
      advertisedCommands={CONTROL_COMMANDS}
    />
  );
}
