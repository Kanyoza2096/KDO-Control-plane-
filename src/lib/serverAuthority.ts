/**
 * KDO's client-side view of the KCPG authority contract.
 * This never grants authority; KCPG remains authoritative.
 */
import { getKCPGRestBase, isAllowedKCPGUrl } from './kcpgEndpoint';
import { apiClient } from '../store/useStore';

export interface ServerGuardian { locked: boolean; reason: string | null; changedAt: string; changedBy?: string | null }
export interface CommandLease { leaseId: string; actorId: string; workspaceId: string; autonomyLevel: 'L3'|'L4'; issuedAt: string; expiresAt: string }

export async function getServerGuardian(): Promise<ServerGuardian> {
  const url = `${getKCPGRestBase()}/api/v1/control-plane/authority/guardian`;
  if (!isAllowedKCPGUrl(url)) throw new Error('KCPG endpoint policy rejected authority target');
  const response = await apiClient.get<{ guardian: ServerGuardian }>('/control-plane/authority/guardian');
  return response.guardian;
}

export async function requestAutonomyLease(workspaceId: string, autonomyLevel: 'L3'|'L4', ttlMs = 60_000): Promise<CommandLease> {
  const response = await apiClient.post<{ lease: CommandLease }>('/control-plane/authority/leases', {
    workspace_id: workspaceId,
    autonomy_level: autonomyLevel,
    ttl_ms: ttlMs,
  });
  return response.lease;
}
