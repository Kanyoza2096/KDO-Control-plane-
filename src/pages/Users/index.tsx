import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Users as UsersIcon, Plus, ShieldAlert } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';

export function UsersPage() {
  return <PageContainer>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="flex items-center gap-2 font-mono text-xl font-bold text-slate-100"><UsersIcon className="h-5 w-5 text-cyan-400"/>OPERATOR DIRECTORY &amp; IDENTITY RECORDS</h1><p className="mt-1 text-xs text-slate-400">Backend-reported identities, roles, status and available identity metadata.</p></div><div className="flex items-center gap-2"><Badge variant="warning">INVITATION CONTRACT UNAVAILABLE</Badge><Button disabled variant="secondary" icon={<Plus className="h-4 w-4"/>}>Invite operator</Button></div></div>
    <div className="mt-4"><LiveResourceList queryKey={['users', 'live']} fetcher={() => api.getUsers()} listKeys={['users', 'items', 'data', 'results', 'records']} title="Authoritative identity records" columns={['Identity / id', 'Status']} emptyHint="The backend returned no identity records. No placeholder users are inserted."/></div>
    <Card variant="glass" className="mt-4 p-4"><div className="flex items-start gap-3"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"/><div><h2 className="text-sm font-semibold text-slate-200">Identity administration boundary</h2><p className="mt-1 text-xs leading-5 text-slate-500">Invitations, role changes, suspension and credential resets remain unavailable until the corresponding authorized backend contracts are verified. Read-only records can be inspected in full above.</p></div></div></Card>
  </PageContainer>;
}
export default UsersPage;
