export const DEFAULT_REPOSITORY_FULL_NAME = 'Kanyoza2096/react-native_calculator';
export const DEFAULT_BASE_REF = 'main';

export interface RepositoryBindingPayload {
  repository_full_name: string;
  base_ref?: string;
  expected_revision: number;
}

export interface RepositoryBindingReport {
  repository_full_name: string | null;
  base_ref: string | null;
  base_revision: string | null;
  base_sha: string | null;
}

export type RepositoryBindingBuildResult =
  | { ok: true; payload: RepositoryBindingPayload }
  | { ok: false; error: string };

const OWNER_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPOSITORY_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;
const FORBIDDEN_REF_CHARACTERS = /[\u0000-\u0020\u007f~^:?*\[\\]/;
const PINNED_SHA_PATTERN = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readPath(root: unknown, path: string): unknown {
  if (!path) return root;
  let current: unknown = root;
  for (const segment of path.split('.')) {
    if (!isRecord(current)) return undefined;
    current = current[segment];
  }
  return current;
}

function readString(root: unknown, paths: readonly string[]): string | null {
  for (const path of paths) {
    const value = readPath(root, path);
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

export function validateRepositoryFullName(value: unknown): string | null {
  if (typeof value !== 'string') return 'Enter a repository as owner/name.';
  const fullName = value.trim();
  if (!fullName) return 'Enter a repository as owner/name.';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(fullName)) return 'Use owner/name, not a repository URL.';
  if (/\s|[\u0000-\u001f\u007f]/.test(fullName)) return 'Repository name cannot contain whitespace or control characters.';

  const parts = fullName.split('/');
  if (parts.length !== 2) return 'Repository must use exactly owner/name.';

  const [owner, name] = parts;
  if (!OWNER_PATTERN.test(owner)) return 'Repository owner contains unsupported characters.';
  if (!REPOSITORY_PATTERN.test(name) || name === '.' || name === '..') return 'Repository name contains unsupported characters.';
  return null;
}

export function validateBaseRef(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return 'Base ref must be text.';

  const ref = value.trim();
  if (!ref) return null;
  if (ref.length > 255) return 'Base ref is too long.';
  if (FORBIDDEN_REF_CHARACTERS.test(ref)) return 'Base ref contains characters that are not allowed in a Git ref.';
  if (
    ref.includes('..')
    || ref.includes('@{')
    || ref.startsWith('/')
    || ref.endsWith('/')
    || ref.includes('//')
    || ref.endsWith('.')
    || ref.endsWith('.lock')
    || ref.startsWith('-')
  ) {
    return 'Base ref is not a valid Git ref.';
  }
  return null;
}

export function buildRepositoryBindingPayload(input: {
  repository_full_name: string;
  base_ref?: string;
  expected_revision?: number | string | null;
}): RepositoryBindingBuildResult {
  const repositoryError = validateRepositoryFullName(input.repository_full_name);
  if (repositoryError) return { ok: false, error: repositoryError };

  const baseRefError = validateBaseRef(input.base_ref);
  if (baseRefError) return { ok: false, error: baseRefError };

  const revision = typeof input.expected_revision === 'number'
    ? input.expected_revision
    : Number(input.expected_revision);
  if (!Number.isInteger(revision) || revision < 1) {
    return { ok: false, error: 'The selected task has no valid current revision. Refresh task evidence before binding a repository.' };
  }

  const baseRef = typeof input.base_ref === 'string' ? input.base_ref.trim() : '';
  return {
    ok: true,
    payload: {
      repository_full_name: input.repository_full_name.trim(),
      ...(baseRef ? { base_ref: baseRef } : {}),
      expected_revision: revision,
    },
  };
}

export function isPinnedSha(value: unknown): value is string {
  return typeof value === 'string' && PINNED_SHA_PATTERN.test(value.trim());
}

const PINNED_SHA_ROOTS = [
  '',
  'data',
  'result',
  'response',
  'task',
  'repository',
  'repository_ref',
  'repository_binding',
  'binding',
  'data.task',
  'data.task.repository',
  'data.task.repository_binding',
  'data.repository',
  'data.repository_binding',
  'data.binding',
  'result.task',
  'result.repository',
  'result.repository_binding',
  'result.binding',
  'task.repository',
  'task.repository_binding',
  'task.binding',
];

const PINNED_SHA_KEYS = [
  'pinned_base_sha',
  'pinned_base_revision',
  'pinned_revision',
  'base_sha',
  'pinned_sha',
  'base_revision',
  'repository_sha',
  'resolved_base_sha',
  'resolved_sha',
  'base_commit_sha',
  'base_commit',
  'commit_sha',
  'revision_sha',
  'base_revision_sha',
];

export function extractPinnedBaseSha(value: unknown): string | null {
  for (const root of PINNED_SHA_ROOTS) {
    for (const key of PINNED_SHA_KEYS) {
      const candidate = readPath(value, root ? `${root}.${key}` : key);
      if (isPinnedSha(candidate)) return candidate.trim();
    }
    if (root.includes('repository') || root.includes('binding')) {
      const shaCandidate = readPath(value, `${root}.sha`);
      if (isPinnedSha(shaCandidate)) return shaCandidate.trim();
      const revisionCandidate = readPath(value, `${root}.revision`);
      if (isPinnedSha(revisionCandidate)) return revisionCandidate.trim();
    }
  }
  return null;
}

const REPOSITORY_NAME_PATHS = [
  'repository_full_name',
  'repo_full_name',
  'repository_ref',
  'repository',
  'repository_ref.full_name',
  'repository_ref.repository_full_name',
  'repository.full_name',
  'repository.repo_full_name',
  'repository.repository_full_name',
  'repository.name',
  'repository_binding.repository_full_name',
  'repository_binding.repository_ref',
  'binding.repository_full_name',
  'binding.repository_ref',
  'task.repository_full_name',
  'task.repository_ref',
  'task.repository.full_name',
  'task.repository_binding.repository_full_name',
  'task.repository_binding.repository_ref',
  'data.task.repository_full_name',
  'data.task.repository_ref',
  'data.task.repository.full_name',
  'data.task.repository_binding.repository_full_name',
  'data.repository_full_name',
  'data.repository_ref',
  'data.repository.full_name',
  'result.repository_full_name',
  'result.repository_ref',
  'result.repository.full_name',
];

const BASE_REF_PATHS = [
  'base_ref',
  'repository_base_ref',
  'repository_ref.base_ref',
  'repository.base_ref',
  'repository.ref',
  'repository_binding.base_ref',
  'repository_binding.ref',
  'binding.base_ref',
  'binding.ref',
  'task.base_ref',
  'task.repository.base_ref',
  'task.repository.ref',
  'task.repository_binding.base_ref',
  'data.task.repository.base_ref',
  'data.task.repository.ref',
  'data.base_ref',
  'data.repository.base_ref',
  'result.base_ref',
  'result.repository.base_ref',
];

const BASE_REVISION_PATHS = [
  'base_revision',
  'pinned_revision',
  'repository_base_revision',
  'repository_ref.base_revision',
  'repository_ref.revision',
  'repository.base_revision',
  'repository.revision',
  'repository.revision_sha',
  'repository_binding.base_revision',
  'repository_binding.revision',
  'binding.base_revision',
  'binding.revision',
  'task.base_revision',
  'task.repository.base_revision',
  'task.repository.revision',
  'task.repository_binding.base_revision',
  'data.task.repository.base_revision',
  'data.task.repository.revision',
  'data.base_revision',
  'data.repository.base_revision',
  'result.base_revision',
  'result.repository.base_revision',
];

export function extractRepositoryBinding(value: unknown): RepositoryBindingReport {
  const baseSha = extractPinnedBaseSha(value);
  return {
    repository_full_name: readString(value, REPOSITORY_NAME_PATHS),
    base_ref: readString(value, BASE_REF_PATHS),
    base_revision: readString(value, BASE_REVISION_PATHS) ?? baseSha,
    base_sha: baseSha,
  };
}

const BINDING_TASK_ID_PATHS = [
  'task_id',
  'task.task_id',
  'data.task_id',
  'data.task.task_id',
  'result.task_id',
  'result.task.task_id',
];

const DETAIL_TASK_ID_PATHS = [...BINDING_TASK_ID_PATHS, 'id', 'task.id', 'data.id', 'result.id'];

/** GitHub treats owner/name case-insensitively; everything else must match exactly. */
export function repositoryFullNameMatches(left: unknown, right: unknown): boolean {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const a = left.trim().toLowerCase();
  const b = right.trim().toLowerCase();
  return Boolean(a) && a === b;
}

export type RepositoryBindingVerificationStage = 'response' | 'persisted';

export interface RepositoryBindingVerification {
  ok: boolean;
  error: string | null;
  stage: RepositoryBindingVerificationStage | null;
  binding: RepositoryBindingReport;
}

function failedVerification(
  stage: RepositoryBindingVerificationStage,
  error: string,
  binding: RepositoryBindingReport,
): RepositoryBindingVerification {
  return { ok: false, error, stage, binding };
}

/**
 * A bind response and the refreshed task evidence must both prove the same
 * task, repository and immutable commit. Generic activity labels are not
 * evidence, so nothing may be planned until both checks pass.
 */
export function verifyRepositoryBinding(input: {
  taskId: string;
  requestedFullName: string;
  response?: unknown;
  detail?: unknown;
}): RepositoryBindingVerification {
  const taskId = input.taskId.trim();
  const requested = input.requestedFullName.trim();
  let binding = extractRepositoryBinding(input.response);

  if (input.response !== undefined) {
    const responseTaskId = readString(input.response, BINDING_TASK_ID_PATHS);
    if (!responseTaskId) {
      return failedVerification('response', 'The repository binding response did not confirm the task identity. No plan was generated.', binding);
    }
    if (responseTaskId !== taskId) {
      return failedVerification('response', `The repository binding response was for task ${responseTaskId}, not ${taskId}. No plan was generated.`, binding);
    }
    if (!binding.repository_full_name) {
      return failedVerification('response', 'The repository binding response did not report a bound repository. No plan was generated.', binding);
    }
    if (!repositoryFullNameMatches(binding.repository_full_name, requested)) {
      return failedVerification('response', `The repository binding response reported ${binding.repository_full_name}, not the requested ${requested}. No plan was generated.`, binding);
    }
    if (!binding.base_sha) {
      return failedVerification('response', 'The repository binding response did not include an immutable commit SHA. The binding is not verified, so no plan was generated.', binding);
    }
  }

  if (input.detail !== undefined) {
    binding = extractRepositoryBinding(input.detail);
    const detailTaskId = readString(input.detail, DETAIL_TASK_ID_PATHS);
    if (detailTaskId && detailTaskId !== taskId) {
      return failedVerification('persisted', `Refreshed task evidence was for task ${detailTaskId}, not ${taskId}. No plan was generated.`, binding);
    }
    if (!binding.repository_full_name) {
      return failedVerification('persisted', 'Refreshed task evidence does not report a bound repository. The binding was not persisted, so no plan was generated.', binding);
    }
    if (!repositoryFullNameMatches(binding.repository_full_name, requested)) {
      return failedVerification('persisted', `Refreshed task evidence reports repository ${binding.repository_full_name}, not the requested ${requested}. No plan was generated.`, binding);
    }
    if (!binding.base_sha) {
      return failedVerification('persisted', 'Refreshed task evidence does not report an immutable commit SHA. The binding is not verified, so no plan was generated.', binding);
    }
  }

  return { ok: true, error: null, stage: null, binding };
}
