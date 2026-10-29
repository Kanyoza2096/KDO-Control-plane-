import React, { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ShieldAlert, Plus, Trash2, Globe, Lock, Search } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';

interface BlockedIP {
  ip: string;
  country: string;
  flag: string;
  attempts: number;
  reason: string;
  blockedAt: string;
  status: 'PERMANENT' | 'TEMPORARY' | 'MONITORING';
}

export function IPBlocklistMatrix() {
  const { showToast } = useStore();
  const [list, setList] = useState<BlockedIP[]>([]);
  const [loading, setLoading] = useState(true);
  const [newIp, setNewIp] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const response: any = await api.getGuardianBlocklist();
      const rows = Array.isArray(response) ? response : response?.items || response?.blocklist || response?.data || [];
      setList(Array.isArray(rows) ? rows : []);
    } catch (error: any) {
      showToast(`Blocklist load failed: ${error?.message || 'backend error'}`);
      setList([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const handleAddIp = async (e: React.FormEvent) => {
    e.preventDefault();
    const ip = newIp.trim();
    if (!ip) return;
    try {
      const result = await runGovernedCommand('guardian.blocklist.add', { ip });
      if (!result.ok) throw new Error(result.message);
      setNewIp('');
      await load();
      showToast(`IP Address ${ip} added to the backend blocklist.`);
    } catch (error: any) { showToast(`Blocklist update failed: ${error?.message || 'backend error'}`); }
  };

  const handleRemoveIp = async (ip: string) => {
    try {
      const result = await runGovernedCommand('guardian.blocklist.remove', { ip });
      if (!result.ok) throw new Error(result.message);
      await load();
      showToast(`IP Address ${ip} removed from the backend blocklist.`);
    } catch (error: any) { showToast(`Blocklist removal failed: ${error?.message || 'backend error'}`); }
  };

  const filtered = list.filter(
    item => item.ip.includes(searchTerm) || item.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card className="space-y-4 font-mono text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-400" />
          <h3 className="text-sm font-bold text-white tracking-wide uppercase">
            Zero-Trust IP Blocklist Matrix
          </h3>
          <Badge variant="error" size="sm">{loading ? '…' : `${list.length} Banned IPs`}</Badge>
        </div>

        <form onSubmit={handleAddIp} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="e.g. 192.168.1.100"
            value={newIp}
            onChange={(e) => setNewIp(e.target.value)}
            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono text-xs w-36"
          />
          <Button size="sm" variant="danger" type="submit" leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Ban IP
          </Button>
        </form>
      </div>

      <div className="flex items-center gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
        <Search className="w-3.5 h-3.5 text-slate-500" />
        <input
          type="text"
          placeholder="Search IP or threat reason..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-transparent border-none text-slate-200 focus:outline-none text-xs w-full"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold text-[11px] uppercase">
              <th className="py-2 px-2">IP Address</th>
              <th className="py-2 px-2">Region</th>
              <th className="py-2 px-2">Threat Reason</th>
              <th className="py-2 px-2">Blocks</th>
              <th className="py-2 px-2">Policy</th>
              <th className="py-2 px-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {filtered.map((item) => (
              <tr key={item.ip} className="hover:bg-slate-800/30 transition-colors">
                <td className="py-2.5 px-2 text-cyan-400 font-bold flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-rose-400" />
                  {item.ip}
                </td>
                <td className="py-2.5 px-2 text-slate-300">
                  <span className="mr-1">{item.flag}</span>
                  {item.country}
                </td>
                <td className="py-2.5 px-2 text-slate-400 truncate max-w-[200px]">{item.reason}</td>
                <td className="py-2.5 px-2 text-amber-400 font-semibold">{item.attempts.toLocaleString()}</td>
                <td className="py-2.5 px-2">
                  <Badge variant={item.status === 'PERMANENT' ? 'error' : item.status === 'TEMPORARY' ? 'warning' : 'secondary'} size="sm">
                    {item.status}
                  </Badge>
                </td>
                <td className="py-2.5 px-2 text-right">
                  <button
                    onClick={() => handleRemoveIp(item.ip)}
                    className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Unblock IP"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
