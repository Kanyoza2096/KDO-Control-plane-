import type { SafetyAdvertisedDescriptor } from './commandSafetyContract';

/**
 * Admission is an operator UX gate, not a server authority or security token.
 * To keep it honest, admission is bound to an immutable snapshot of every input
 * that the preview evaluated. Editing parameters, switching workspace, a
 * registry refresh, a role/scope change, or a Guardian/autonomy change produces
 * a different fingerprint and invalidates the admission.
 *
 * The snapshot is kept in memory. Only its deterministic digest is rendered or
 * compared, so raw parameter values are never logged or surfaced.
 */

export interface AdmissionCommandDefinition {
  id: string;
  risk: 'safe' | 'caution' | 'dangerous';
  requiredRole: string;
  scopes: string[];
  workspaceRequired: boolean;
}

export interface AdmissionDescriptorSnapshot {
  id: string | null;
  minRole: string | null;
  risk: string | null;
  scopes: string[] | null;
  workspaceRequired: boolean | null;
  lifecycle: string | null;
  observedAt: string | null;
  evidenceCount: number | null;
  evidenceDigest: string | null;
}

export interface AdmissionSnapshot {
  commandId: string;
  /** Canonical JSON of the exact admitted parameters. Never rendered or logged. */
  paramsCanonical: string;
  workspaceId: string | null;
  sessionRole: string;
  sessionScopes: string[];
  sessionCredentialStatus: string;
  commandReady: boolean;
  commandAuthority: string | null;
  advertisedState: 'loading' | 'ready' | 'error';
  descriptor: AdmissionDescriptorSnapshot | null;
  guardianPosture: string;
  autonomyLevel: string;
  acknowledged: boolean;
  definitionFingerprint: string;
}

export interface AdmissionSnapshotInput {
  command: AdmissionCommandDefinition;
  params: Record<string, unknown>;
  workspaceId?: string | null;
  role: string;
  scopes: string[];
  credentialStatus: string;
  commandReady: boolean;
  commandAuthority?: string | null;
  advertisementState: 'loading' | 'ready' | 'error';
  advertised: SafetyAdvertisedDescriptor | null;
  guardianPosture: string;
  autonomyLevel: string;
  acknowledged: boolean;
}

/** Deterministic JSON with recursively sorted object keys. */
export function canonicalize(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  const kind = typeof value;
  if (kind === 'number') return Number.isFinite(value as number) ? String(value) : 'null';
  if (kind === 'boolean') return value ? 'true' : 'false';
  if (kind === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => canonicalize(item)).join(',')}]`;
  if (kind === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).filter((key) => record[key] !== undefined).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(record[key])}`).join(',')}}`;
  }
  return 'null';
}

function fnv1a(input: string, seed: number): number {
  let hash = seed >>> 0;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Non-cryptographic deterministic digest used only to compare preview inputs.
 * It is not an authority token and cannot be used to reconstruct parameters.
 */
export function admissionDigest(input: string): string {
  return [
    fnv1a(input, 0x811c9dc5),
    fnv1a(input, 0x1b873593),
    fnv1a(`kdo:${input}`, 0x85ebca6b),
    fnv1a(`${input}:kdo`, 0xc2b2ae35),
  ].map((part) => part.toString(16).padStart(8, '0')).join('');
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value as Record<string, unknown>)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
  }
  return value;
}

function sortedScopes(scopes: string[]): string[] {
  return [...new Set(scopes)].sort();
}

function descriptorSnapshot(advertised: SafetyAdvertisedDescriptor | null): AdmissionDescriptorSnapshot | null {
  if (!advertised) return null;
  return {
    id: advertised.id ?? null,
    minRole: advertised.minRole ?? null,
    risk: advertised.risk ?? null,
    scopes: Array.isArray(advertised.scopes) ? [...advertised.scopes].sort() : null,
    workspaceRequired: typeof advertised.workspaceRequired === 'boolean' ? advertised.workspaceRequired : null,
    lifecycle: advertised.lifecycle ?? null,
    observedAt: advertised.observedAt ?? null,
    evidenceCount: Array.isArray(advertised.evidence) ? advertised.evidence.length : null,
    evidenceDigest: Array.isArray(advertised.evidence) ? admissionDigest(canonicalize(advertised.evidence)) : null,
  };
}

export function buildAdmissionSnapshot(input: AdmissionSnapshotInput): AdmissionSnapshot {
  const definitionFingerprint = admissionDigest(canonicalize({
    id: input.command.id,
    risk: input.command.risk,
    requiredRole: input.command.requiredRole,
    scopes: sortedScopes(input.command.scopes),
    workspaceRequired: input.command.workspaceRequired,
  }));

  return deepFreeze({
    commandId: input.command.id,
    paramsCanonical: canonicalize(input.params),
    workspaceId: input.workspaceId ?? null,
    sessionRole: input.role,
    sessionScopes: sortedScopes(input.scopes),
    sessionCredentialStatus: input.credentialStatus,
    commandReady: input.commandReady,
    commandAuthority: input.commandAuthority ?? null,
    advertisedState: input.advertisementState,
    descriptor: descriptorSnapshot(input.advertised),
    guardianPosture: input.guardianPosture,
    autonomyLevel: input.autonomyLevel,
    acknowledged: input.acknowledged,
    definitionFingerprint,
  });
}

export function admissionFingerprint(snapshot: AdmissionSnapshot): string {
  return admissionDigest(canonicalize(snapshot));
}

export function isAdmissionCurrent(admittedFingerprint: string | null, currentSnapshot: AdmissionSnapshot | null): boolean {
  if (!admittedFingerprint || !currentSnapshot) return false;
  return admissionFingerprint(currentSnapshot) === admittedFingerprint;
}
