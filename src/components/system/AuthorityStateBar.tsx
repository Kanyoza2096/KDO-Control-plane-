import type { ReactNode } from 'react';
import { ShieldCheck, Radio, Database, KeyRound } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

function Cell({ icon, label, value, tone = 'neutral' }: { icon: ReactNode; label: string; value: string; tone?: 'good'|'warn'|'bad'|'neutral' }) {
  return <div className="authority-cell"><span className="authority-icon">{icon}</span><span className="authority-label">{label}</span><b className={cn(`authority-value authority-${tone}`)}>{value}</b></div>;
}

export function AuthorityStateBar() {
  const workspaceId = useStore(s => s.workspaceId);
  const role = useStore(s => s.operatorRole);
  const scopes = useStore(s => s.credentialScopes);
  const credentialStatus = useStore(s => s.credentialStatus);
  const ws = useStore(s => s.wsConnected);
  const live = useStore(s => s.isUsingLiveBackendData);
  const lastSyncAt = useStore(s => s.lastSyncAt);
  const age = lastSyncAt ? Math.max(0, Math.round((Date.now() - new Date(lastSyncAt).getTime()) / 1000)) : null;
  const sync = age == null ? 'NO SAMPLE' : age < 60 ? `${age}s` : `${Math.round(age / 60)}m`;
  return <section className="authority-bar" aria-label="Control plane authority state">
    <Cell icon={<ShieldCheck/>} label="AUTHORITY" value={credentialStatus === 'active' ? role.toUpperCase() : 'UNVERIFIED'} tone={credentialStatus === 'active' ? 'good' : 'bad'} />
    <Cell icon={<Database/>} label="WORKSPACE" value={workspaceId || 'MISSING'} tone={workspaceId ? 'good' : 'bad'} />
    <Cell icon={<KeyRound/>} label="SCOPES" value={scopes.length ? `${scopes.length} ACTIVE` : 'NONE'} tone={scopes.length ? 'good' : 'warn'} />
    <Cell icon={<Radio/>} label="REALTIME" value={ws ? 'CONNECTED' : 'OFFLINE'} tone={ws ? 'good' : 'warn'} />
    <div className="authority-source"><span>TRUTH SOURCE</span><b>{live ? 'BACKEND' : 'NONE'}</b><small>{live ? `last sample ${sync} ago` : 'authoritative telemetry unavailable'}</small></div>
  </section>;
}
