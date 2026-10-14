import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { Users as UsersIcon, Plus, Search, Shield, Key, Mail, MoreVertical } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'suspended' | 'invited';
  lastActive: string;
  authMethod: string;
}

export function UsersPage() {
  const { showToast } = useStore();
  const [search, setSearch] = useState('');

  const [users, setUsers] = useState<User[]>([]);

  const filtered = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['users', 'live']}
        fetcher={() => api.getUsers()}
        listKeys={['users','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <UsersIcon className="w-5 h-5 text-cyan-400" />
            OPERATOR DIRECTORY & IDENTITY ACCOUNTS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Cryptographic identity credentials, role permissions, active sessions, and hardware authenticators
          </p>
        </div>

        <Button onClick={() => showToast('Operator invitation is not exposed by the backend contract yet.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Invite Operator
        </Button>
      </div>

      <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
        <div className="flex items-center gap-3 pb-2 border-b border-white/5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search operators by name, email, or cryptographic role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-slate-200 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 px-3">OPERATOR</th>
                <th className="py-2 px-3">ROLE</th>
                <th className="py-2 px-3">AUTHENTICATOR</th>
                <th className="py-2 px-3">LAST ACTIVE</th>
                <th className="py-2 px-3 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-200">{u.name}</div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5 text-[10px]">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-300">{u.authMethod}</td>
                  <td className="py-3 px-3 text-slate-400">{u.lastActive}</td>
                  <td className="py-3 px-3 text-right">
                    <Badge variant={u.status === 'active' ? 'emerald' : 'amber'}>
                      {u.status.toUpperCase()}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PageContainer>
  );
}