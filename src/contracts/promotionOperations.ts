/**
 * V2.44 Capability Promotion contract.
 *
 * Promotion is deliberately separate from certification. Until the gateway
 * exposes authoritative lifecycle/exposure commands, this contract may only
 * report observed readiness and NOT_ADMITTED states. It must never infer that
 * a capability is customer-enabled from command presence or UI state.
 */
export type PromotionStatus = 'ELIGIBLE' | 'BLOCKED' | 'NOT_PROVEN' | 'NOT_ADMITTED';

export interface PromotionCapability {
  capabilityId: string;
  name: string;
  certification: 'CERTIFIED' | 'NOT_PROVEN';
  promotionEligibility: PromotionStatus;
  customerExposure: 'ENABLED' | 'DISABLED' | 'NOT_PROVEN';
  requiredConnectors: string[];
  requiredPermissions: string[];
  requiredPolicies: string[];
  requiredWorkforce: string[];
  dependencies: string[];
  workspaceReadiness: 'READY' | 'NOT_PROVEN';
  blockers: string[];
  rolloutScope: 'GLOBAL' | 'SELECTED_WORKSPACES' | 'NOT_ADMITTED';
}

export interface PromotionSnapshot {
  schema: 'KDO.PromotionOperationsSnapshot/v1';
  status: PromotionStatus;
  capabilities: PromotionCapability[];
  certifiedCount: number;
  eligibleCount: number;
  customerEnabledCount: number;
  blockers: string[];
  observedAt: string;
  sourceAuthority: 'backend_observation';
  mutationAdmitted: false;
}


function normalizeCommands(payload: unknown): Array<Record<string, unknown>> {
  const value = payload as any;
  const candidates = Array.isArray(value)
    ? value
    : Array.isArray(value?.commands)
      ? value.commands
      : Array.isArray(value?.data?.commands)
        ? value.data.commands
        : [];
  return candidates.filter((x: unknown): x is Record<string, unknown> => Boolean(x && typeof x === 'object'));
}

function commandId(item: Record<string, unknown>): string {
  return String(item.id ?? item.name ?? 'unknown');
}

function commandLabel(item: Record<string, unknown>): string {
  return String(item.label ?? item.name ?? item.id ?? 'Unknown capability');
}

/**
 * Current backend does not expose authoritative certification/promotion or
 * workspace-exposure lifecycle records. Therefore every observed command is
 * a promotion candidate, not a promoted capability.
 */
export function buildPromotionSnapshot(raw: {
  commands: unknown;
  readModel: unknown;
  connectors: unknown;
}): PromotionSnapshot {
  const commands = normalizeCommands(raw.commands);
  const readModelAvailable = raw.readModel != null;
  const connectorsAvailable = raw.connectors != null;
  const baseBlocker = 'Authoritative capability certification and customer-exposure lifecycle endpoints are not exposed.';

  const capabilities: PromotionCapability[] = commands.map((item) => ({
    capabilityId: commandId(item),
    name: commandLabel(item),
    certification: 'NOT_PROVEN',
    promotionEligibility: 'NOT_ADMITTED',
    customerExposure: 'NOT_PROVEN',
    requiredConnectors: [],
    requiredPermissions: [],
    requiredPolicies: [],
    requiredWorkforce: [],
    dependencies: [],
    workspaceReadiness: connectorsAvailable && readModelAvailable ? 'NOT_PROVEN' : 'NOT_PROVEN',
    blockers: [baseBlocker, 'Capability-specific promotion requirements are not authoritative in the current backend projection.'],
    rolloutScope: 'NOT_ADMITTED',
  }));

  const blockers = capabilities.length
    ? Array.from(new Set(capabilities.flatMap((x) => x.blockers)))
    : [baseBlocker, 'No runtime capability registry was observed.'];

  return {
    schema: 'KDO.PromotionOperationsSnapshot/v1',
    status: 'NOT_ADMITTED',
    capabilities,
    certifiedCount: 0,
    eligibleCount: 0,
    customerEnabledCount: 0,
    blockers,
    observedAt: (raw.readModel as any)?.observedAt ?? (raw.readModel as any)?.observed_at ?? (raw.commands as any)?.observedAt ?? (raw.commands as any)?.observed_at ?? (raw.connectors as any)?.observedAt ?? (raw.connectors as any)?.observed_at ?? 'UNKNOWN',
    sourceAuthority: 'backend_observation',
    mutationAdmitted: false,
  };
}

export const PROMOTION_CONTRACT = {
  schema: 'KDO.PromotionOperationsContract/v1',
  readEndpoints: [
    'GET /command-center/read-model',
    'GET /commands',
    'GET /system/connectors',
  ],
  futureAuthoritativeEndpoints: [
    'GET /capabilities/{capability_id}/promotion',
    'POST /capabilities/{capability_id}/promote',
    'POST /capabilities/{capability_id}/rollback',
  ],
  boundary: 'Certification does not grant customer exposure. Promotion requires authoritative policy, workspace eligibility, configuration and lifecycle evidence.',
  currentMutationState: 'NOT_ADMITTED',
  rollbackRule: 'Customer-enabled capabilities must be able to regress to a non-customer state when authoritative evidence or policy requirements fail.',
} as const;
