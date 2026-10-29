import type { ReactNode } from 'react';
import { ShieldCheck, Radio, Database, KeyRound } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

function Cell({ icon, label, value, tone = 'neutral' }: { icon: ReactNode; label: string; value: string; tone?: 'good'|'warn'|'bad'|'neutral' }) {
  return <div className="authority-cell"><span className="authority-icon">{icon}</span><span className="authority-label">{label}</span><b className={cn(`authority-value authority-${tone}`)}>{value}</b></div>;
}

export function AuthorityStateBar() {
  const workspaceId = useStore(s => s.workspaceId);
  const scopes = useStore(s => s.credentialScopes);
  const credentialStatus = useStore(s => s.credentialStatus);
  const authority = useStore(s => s.authorityState);
  const operatorRole = useStore(s => s.operatorRole);
  const lastSyncAt = useStore(s => s.lastSyncAt);
  const age = lastSyncAt ? Math.max(0, Math.round((Date.now() - new Date(lastSyncAt).getTime()) / 1000)) : null;
  const sync = age == null ? 'NO SAMPLE' : age < 60 ? `${age}s` : `${Math.round(age / 60)}m`;
  return <section className="authority-bar" aria-label="Control plane authority state">
    <Cell icon={<ShieldCheck/>} label="AUTHORITY" value={operatorRole === 'owner' ? 'OWNER / SUPERUSER' : operatorRole.toUpperCase()} tone={operatorRole === 'owner' || operatorRole === 'admin' || operatorRole === 'operator' ? 'good' : 'warn'} />
    <Cell icon={<ShieldCheck/>} label="COMMAND AUTHORITY" value={authority.commandAuthority} tone={authority.commandAuthority === 'AUTHORIZED' ? 'good' : authority.failure ? 'bad' : 'warn'} />
    <Cell icon={<Database/>} label="WORKSPACE" value={workspaceId || 'MISSING'} tone={workspaceId ? 'good' : 'bad'} />
    <Cell icon={<KeyRound/>} label="SCOPES" value={scopes.length ? `${scopes.length} ACTIVE` : 'NONE'} tone={scopes.length ? 'good' : 'warn'} />
    <Cell icon={<Radio/>} label="REALTIME" value={authority.realtime.toUpperCase()} tone={authority.realtime === 'connected' ? 'good' : 'warn'} />
    <div className="authority-source"><span>OPERATIONAL POSTURE</span><b>{authority.operationalPosture}</b><small>{authority.telemetry === 'fresh' ? `telemetry fresh · ${sync}` : authority.failure || 'posture unavailable'}</small><small>DISPATCH · {authority.dispatchReadiness.replaceAll('_', ' ')}</small></div>
  </section>;
}
