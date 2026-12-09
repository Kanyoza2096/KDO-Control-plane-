import { useCallback } from 'react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { useDirectorSource } from './useDirectorSource';

const extractRecord = (payload: any) => payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : null;
const extractTimeline = (payload: any) => payload && typeof payload === 'object' && Array.isArray(payload.events) ? payload : null;

export function useDirectorMissionDetail(missionId: string) {
  const workspaceId = useStore((state) => state.workspaceId);
  const credentialStatus = useStore((state) => state.credentialStatus);
  const enabled = credentialStatus === 'active' && Boolean(workspaceId) && Boolean(missionId);

  const loadControl = useCallback(() => api.getDirectorMissionControl(missionId), [missionId]);
  const loadTimeline = useCallback(() => api.getDirectorMissionTimeline(missionId, 100), [missionId]);

  const control = useDirectorSource({
    load: loadControl,
    extract: extractRecord,
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Mission Control projection',
    pollMs: 30_000,
  });
  const timeline = useDirectorSource({
    load: loadTimeline,
    extract: extractTimeline,
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Mission timeline',
    pollMs: 20_000,
  });

  return {
    control,
    timeline,
    refresh: () => {
      control.refresh();
      timeline.refresh();
    },
  };
}
