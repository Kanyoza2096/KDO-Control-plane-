import { describeFieldValue } from '../../lib/activityLanguage';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TableActivity } from './types';
import { Database, ArrowUpDown } from 'lucide-react';

interface TableActivityTableProps {
  tables: TableActivity[];
}

export function TableActivityTable({ tables }: TableActivityTableProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Database className="w-4 h-4 text-cyan-400" />
          Database activity
        </h2>
        <Badge variant="cyan" size="sm">
          {tables.length} monitored tables
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-[11px]">
              <th className="pb-2 font-medium">Table</th>
              <th className="pb-2 font-medium">Reads per second</th>
              <th className="pb-2 font-medium">Writes per second</th>
              <th className="pb-2 font-medium">Deletes per second</th>
              <th className="pb-2 font-medium">Most recent activity</th>
              <th className="pb-2 font-medium text-right">Current status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {tables.map((tbl, i) => (
              <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                <td className="py-2.5 font-bold text-slate-200 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                  {tbl.tableName}
                </td>
                <td className="py-2.5 text-cyan-300 font-semibold">{tbl.readsPerSec == null ? '—' : `${tbl.readsPerSec} req/s`}</td>
                <td className="py-2.5 text-emerald-400 font-semibold">{tbl.writesPerSec == null ? '—' : `${tbl.writesPerSec} op/s`}</td>
                <td className="py-2.5 text-rose-400 font-semibold">{tbl.deletesPerSec == null ? '—' : `${tbl.deletesPerSec} op/s`}</td>
                <td className="py-2.5 text-slate-400 text-[11px]">{tbl.lastActivity}</td>
                <td className="py-2.5 text-right">
                  <Badge
                    variant={
                      tbl.status === 'active' ? 'success' : tbl.status === 'idle' ? 'warning' : tbl.status === 'stagnated' ? 'rose' : 'secondary'
                    }
                    size="sm"
                  >
                    {describeFieldValue('status', tbl.status)}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
