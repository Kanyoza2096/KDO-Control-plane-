/**
 * Defense-in-depth guard for privileged upstream runtime components.
 *
 * The edge proxy already refuses every upstream `/api/*` route. These guards
 * ensure that even a direct server-side import cannot open the upstream SQLite
 * database, spawn a PTY, or start the local gateway in a KDO deployment.
 *
 * Escape hatch `KDO_ALLOW_UPSTREAM_RUNTIME=1` exists only for local upstream
 * parity debugging. It must never be set in a KDO deployment.
 */
export function isUpstreamRuntimeDisabled(): boolean {
  return process.env.KDO_ALLOW_UPSTREAM_RUNTIME !== '1';
}

export function assertUpstreamRuntimeDisabled(component: string): void {
  if (!isUpstreamRuntimeDisabled()) return;
  throw new Error(
    `[KDO] Upstream ${component} is disabled in KDO Command Center. `
    + 'Use KCPG and the KDO Action Kernel governance path instead.',
  );
}
