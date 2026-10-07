import { CONTROL_PLANE_RESOURCES, type ControlPlaneResourceKind } from '../lib/controlPlaneResources';

export type ResourceObservationState = 'OBSERVED' | 'UNKNOWN' | 'STALE' | 'CONFLICTED';
export type ResourceLifecycle = 'NOT_BOUND' | 'BOUND' | 'CERTIFIED' | 'ACTIVE' | 'UNKNOWN';

export interface ResourceCatalogRecord {
  kind: ControlPlaneResourceKind;
  id: string;
  name: string;
  description?: string;
  observation: ResourceObservationState;
  lifecycle: ResourceLifecycle;
  observedAt?: string;
  workspaceId?: string;
  source: string;
}

export interface ResourceCatalogSnapshot {
  schema: 'kdo.resource-catalog/v1';
  observedAt?: string;
  source: 'authoritative-runtime' | 'contract-registry';
  records: readonly ResourceCatalogRecord[];
}

export const RESOURCE_CATALOG_SCHEMA = 'kdo.resource-catalog/v1' as const;

export const RESOURCE_CATALOG_KINDS = CONTROL_PLANE_RESOURCES.map((resource) => resource.kind) as readonly ControlPlaneResourceKind[];

export function catalogDefinition(kind: ControlPlaneResourceKind) {
  return CONTROL_PLANE_RESOURCES.find((resource) => resource.kind === kind);
}

export function normalizeResourceLifecycle(value: unknown): ResourceLifecycle {
  const normalized = String(value ?? '').trim().toUpperCase().replace(/[- ]/g, '_');
  if (normalized === 'NOT_BOUND' || normalized === 'BOUND' || normalized === 'CERTIFIED' || normalized === 'ACTIVE') return normalized;
  return 'UNKNOWN';
}

export function normalizeObservation(value: unknown): ResourceObservationState {
  const normalized = String(value ?? '').trim().toUpperCase();
  if (normalized === 'OBSERVED') return 'OBSERVED';
  if (normalized === 'STALE') return 'STALE';
  if (normalized === 'CONFLICTED' || normalized === 'CONFLICT') return 'CONFLICTED';
  return 'UNKNOWN';
}

export function buildCatalogRecord(kind: ControlPlaneResourceKind, raw: any, index: number, observedAt?: string): ResourceCatalogRecord {
  const id = String(raw?.id ?? raw?.key ?? raw?.slug ?? `${kind}-${index + 1}`);
  const name = String(raw?.name ?? raw?.label ?? raw?.title ?? id);
  const source = String(raw?.source ?? raw?.authoritySource ?? raw?.authority_source ?? 'authoritative-runtime');
  const rawObservation = raw?.observation ?? raw?.observationState ?? raw?.state;
  const observation = rawObservation ? normalizeObservation(rawObservation) : 'OBSERVED';
  return {
    kind,
    id,
    name,
    description: typeof raw?.description === 'string' ? raw.description : undefined,
    observation,
    lifecycle: normalizeResourceLifecycle(raw?.lifecycle ?? raw?.certification ?? raw?.certificationState ?? raw?.status),
    observedAt: typeof raw?.observedAt === 'string' ? raw.observedAt : typeof raw?.observed_at === 'string' ? raw.observed_at : observedAt,
    workspaceId: typeof raw?.workspaceId === 'string' ? raw.workspaceId : typeof raw?.workspace_id === 'string' ? raw.workspace_id : undefined,
    source,
  };
}
