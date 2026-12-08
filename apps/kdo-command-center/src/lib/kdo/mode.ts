/**
 * KDO Command Center operating mode.
 *
 * This build is always a KDO adapter frontend. The upstream Mission Control
 * local runtime (SQLite, agent execution, gateway, terminal/node-pty,
 * filesystem) is never a KDO data source, so the mode is not user-switchable.
 */
export const KDO_ADAPTER_MODE = true as const;

/** Sign-in entry point for the existing KDO control plane. Presentation only. */
export function getKdoSignInUrl(): string {
  const configured = (
    process.env.NEXT_PUBLIC_KDO_SIGN_IN_URL
    || process.env.NEXT_PUBLIC_KDO_SIGNIN_URL
    || ''
  ).trim();
  return configured || '/';
}
