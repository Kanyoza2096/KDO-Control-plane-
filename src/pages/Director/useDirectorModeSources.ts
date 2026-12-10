import { useMemo } from 'react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { DIRECTOR_LOADERS, EXTRACTORS, rowsFrom } from './useDirectorCore';
import { useDirectorSource } from './useDirectorSource';

function useModeContext() {
  const workspaceId = useStore((state) => state.workspaceId);
  const credentialStatus = useStore((state) => state.credentialStatus);
  return { workspaceId, credentialStatus, enabled: credentialStatus === 'active' && Boolean(workspaceId) };
}

export function useDirectorDecisionContext() {
  const { workspaceId, credentialStatus, enabled } = useModeContext();
  return useDirectorSource({
    load: DIRECTOR_LOADERS.decisionContext,
    extract: EXTRACTORS.decisionContext,
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Decision context',
  });
}

export function useDirectorEngines() {
  const { workspaceId, credentialStatus, enabled } = useModeContext();
  const engines = useDirectorSource({
    load: DIRECTOR_LOADERS.engines,
    extract: EXTRACTORS.engines,
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Engine roster',
  });
  const capabilities = useDirectorSource({
    load: DIRECTOR_LOADERS.capabilities,
    extract: EXTRACTORS.capabilities,
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Capability registry',
  });
  return { engines, capabilities, refresh: () => { engines.refresh(); capabilities.refresh(); } };
}

const loadLearningContexts = () => api.getDirectorLearningContexts();
const loadLearningFailures = () => api.getDirectorLearningFailures();
const loadPlans = () => api.getDirectorStrategicPlans(30);

const extractRows = (keys: string[]) => (payload: any) => rowsFrom(payload, keys);

export function useDirectorMemory() {
  const { workspaceId, credentialStatus, enabled } = useModeContext();
  const contexts = useDirectorSource({
    load: loadLearningContexts,
    extract: extractRows(['contexts', 'items', 'results']),
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Learning contexts',
  });
  const failures = useDirectorSource({
    load: loadLearningFailures,
    extract: extractRows(['failures', 'items', 'results']),
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Learning failures',
  });
  const plans = useDirectorSource({
    load: loadPlans,
    extract: extractRows(['plans', 'strategic_plans', 'items', 'results']),
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Strategic proposals',
  });
  const sources = useMemo(() => ({ contexts, failures, plans }), [contexts, failures, plans]);
  return { sources, refresh: () => { contexts.refresh(); failures.refresh(); plans.refresh(); } };
}

export function useDirectorApprovals() {
  const { workspaceId, credentialStatus, enabled } = useModeContext();
  return useDirectorSource({
    load: DIRECTOR_LOADERS.approvals,
    extract: EXTRACTORS.approvals,
    enabled,
    workspaceId,
    credentialStatus,
    label: 'Director approvals',
  });
}
