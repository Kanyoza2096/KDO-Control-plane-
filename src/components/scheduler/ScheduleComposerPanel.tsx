import { useMemo } from 'react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import {
  asCalendarList,
  parseAdvisoryWindows,
  type CalendarLayerState,
  type SchedulerCalendarEvent,
} from '../../lib/schedulerCalendar';
import {
  buildScheduleCommandPayload,
  type ScheduleDispatchResult,
  type SchedulePreview,
} from '../../lib/scheduleComposer';
import type { BrandSchedulerStatus } from './BrandSchedulerCard';
import { ScheduleComposer } from './ScheduleComposer';

function normalizeAdvertisedCommands(data: unknown): Array<{ id: string }> {
  const raw = data as { commands?: unknown; data?: unknown } | unknown[] | null;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.commands)
      ? raw.commands
      : Array.isArray(raw?.data)
        ? raw.data
        : [];
  return list
    .map((command) => ({ id: String((command as { id?: unknown })?.id || '').trim() }))
    .filter((command) => Boolean(command.id));
}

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
  const commandsQuery = useBackendQuery(
    ['scheduler', 'composer', 'commands'],
    () => api.getControlCommands(),
    { enabled: Boolean(workspaceId) },
  );
  const advertisedCommands = useMemo(
    () => normalizeAdvertisedCommands(commandsQuery.data),
    [commandsQuery.data],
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

  const handleRequestSchedule = async (preview: SchedulePreview): Promise<ScheduleDispatchResult> => {
    if (!workspaceId) {
      return { ok: false, message: 'Select a workspace before scheduling.' };
    }
    const payload = buildScheduleCommandPayload(preview, workspaceId);
    if (!payload) {
      return { ok: false, message: 'The preview has no valid UTC instant or brand.' };
    }
    const result = await runGovernedCommand('posts.schedule', { ...payload } as Record<string, unknown>);
    const raw = (result.data ?? {}) as Record<string, unknown>;
    const data = raw.data && typeof raw.data === 'object'
      ? raw.data as Record<string, unknown>
      : raw;
    const scheduledPostId = typeof data.scheduled_post_id === 'string'
      ? data.scheduled_post_id
      : typeof data.scheduledPostId === 'string'
        ? data.scheduledPostId
        : undefined;
    return {
      ok: result.ok && result.lifecycle === 'completed',
      message: result.message,
      scheduledPostId,
      transactionId: result.transactionId,
      lifecycle: result.lifecycle,
      verification: result.verification,
    };
  };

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
      onRequestSchedule={handleRequestSchedule}
      advertisedCommands={advertisedCommands}
    />
  );
}
