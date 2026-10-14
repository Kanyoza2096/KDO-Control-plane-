/**
 * Command Center surface authority declaration.
 * Projection-only: this classifies what a page may claim, not what the backend executes.
 */
export const SURFACE_AUTHORITY_CONTRACT = 'kdo.surface-authority/v1' as const;

export type SurfaceMode = 'PROJECTION' | 'GOVERNANCE' | 'INVESTIGATION' | 'CERTIFICATION';
export type EvidenceClass = 'FRONTEND' | 'AUTHORITATIVE_BACKEND' | 'EXTERNAL_PROVIDER' | 'MISSING';
export type ClaimStrength = 'DESCRIPTIVE' | 'OBSERVED' | 'VERIFIED' | 'CERTIFIED';

export interface SurfaceAuthorityDeclaration {
  surfaceId: string;
  mode: SurfaceMode;
  allowedClaims: readonly ClaimStrength[];
  requiredEvidence: readonly EvidenceClass[];
  mayMutate: boolean;
  mayExecute: false;
  mayAuthorize: false;
  note: string;
}

export const SURFACE_AUTHORITY_RULES: readonly SurfaceAuthorityDeclaration[] = [
  { surfaceId: 'mission-control', mode: 'PROJECTION', allowedClaims: ['DESCRIPTIVE', 'OBSERVED'], requiredEvidence: ['AUTHORITATIVE_BACKEND'], mayMutate: false, mayExecute: false, mayAuthorize: false, note: 'Projects authoritative operational state; consequential controls delegate to governed interfaces.' },
  { surfaceId: 'ai-control-plane', mode: 'PROJECTION', allowedClaims: ['DESCRIPTIVE', 'OBSERVED'], requiredEvidence: ['AUTHORITATIVE_BACKEND'], mayMutate: false, mayExecute: false, mayAuthorize: false, note: 'AI resources are observable resources, never execution authorities.' },
  { surfaceId: 'tool-governance', mode: 'GOVERNANCE', allowedClaims: ['DESCRIPTIVE', 'OBSERVED', 'VERIFIED'], requiredEvidence: ['AUTHORITATIVE_BACKEND'], mayMutate: true, mayExecute: false, mayAuthorize: false, note: 'Can submit governed tool lifecycle intent but cannot invoke providers directly.' },
  { surfaceId: 'investigation', mode: 'INVESTIGATION', allowedClaims: ['DESCRIPTIVE', 'OBSERVED', 'VERIFIED'], requiredEvidence: ['AUTHORITATIVE_BACKEND', 'EXTERNAL_PROVIDER'], mayMutate: false, mayExecute: false, mayAuthorize: false, note: 'Correlates evidence without turning correlation into causation or authority.' },
  { surfaceId: 'certification', mode: 'CERTIFICATION', allowedClaims: ['DESCRIPTIVE', 'OBSERVED', 'VERIFIED', 'CERTIFIED'], requiredEvidence: ['AUTHORITATIVE_BACKEND', 'EXTERNAL_PROVIDER'], mayMutate: false, mayExecute: false, mayAuthorize: false, note: 'May certify only the evidence scope actually proven by authoritative sources.' },
] as const;

export const SURFACE_AUTHORITY_INVARIANTS = [
  'Every consequential surface declares an authority mode and evidence requirement.',
  'No Command Center surface may execute directly, even when its mode is GOVERNANCE or CERTIFICATION.',
  'Frontend state alone cannot establish backend execution, persistence, authorization, provider dispatch, verification or reconciliation.',
  'A VERIFIED claim requires authoritative evidence; a CERTIFIED claim requires the certification contract and its required evidence.',
  'Missing or stale evidence lowers claim strength; it never upgrades to success by fallback.',
  'Investigation may correlate evidence but cannot assert causation without an explicit causal contract.',
  'Governance surfaces submit governed intent; they do not become authorization authorities.',
] as const;

export function getSurfaceAuthority(surfaceId: string): SurfaceAuthorityDeclaration | undefined {
  return SURFACE_AUTHORITY_RULES.find((surface) => surface.surfaceId === surfaceId);
}
