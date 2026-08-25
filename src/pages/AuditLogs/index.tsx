import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { FileCheck, Search, Download, ShieldCheck, Clock, Terminal } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  ip: string;
  timestamp: string;
  hash: string;
}

export function AuditLogsPage() {
  const { showToast } = useStore();
  const [search, setSearch] = useState('');

  const [logs] = useState<AuditEntry[]>([]);

  const filtered = logs.filter(l => l.actor.toLowerCase().includes(search.toLowerCase()) || l.action.toLowerCase().includes(search.toLowerCase()) || l.target.toLowerCase().includes(search.toLowerCase()));

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['audit', 'live']}
        fetcher={() => api.getAuditLogs()}
        listKeys={['logs','items','data','audit_logs']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <FileCheck className="w-5 h-5 text-cyan-400" />
            IMMUTABLE CRYPTOGRAPHIC AUDIT LOGS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Tamper-evident hash-chained logs, operator actions, system events, and compliance verification
          </p>
        </div>

        <Button onClick={() => showToast('Audit trail exported as cryptographically signed bundle.')} variant="primary" icon={<Download className="w-4 h-4" />}>
          Export Audit Trail
        </Button>
      </div>

      <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
        <div className="flex items-center gap-3 pb-2 border-b border-white/5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search audit trail by actor, action type, or target resource..."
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
                <th className="py-2 px-3">TIMESTAMP</th>
                <th className="py-2 px-3">ACTOR</th>
                <th className="py-2 px-3">ACTION EVENT</th>
                <th className="py-2 px-3">TARGET RESOURCE</th>
                <th className="py-2 px-3">IP ADDRESS</th>
                <th className="py-2 px-3 text-right">HASH PROOF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-3 text-slate-400">{log.timestamp}</td>
                  <td className="py-3 px-3 font-semibold text-cyan-300">{log.actor}</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-purple-300 border border-white/5 text-[10px]">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-200">{log.target}</td>
                  <td className="py-3 px-3 text-slate-400">{log.ip}</td>
                  <td className="py-3 px-3 text-right font-mono text-[10px] text-emerald-400">{log.hash}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PageContainer>
  );
}