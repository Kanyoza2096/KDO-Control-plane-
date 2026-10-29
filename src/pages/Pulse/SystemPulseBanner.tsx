import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { Radio, Database, AlertTriangle, Clock } from 'lucide-react';

interface SystemPulseBannerProps {
  totalTables: number;
  activeTablesCount: number;
  stagnatedCount: number;
  avgReadWriteRatio: string;
}

export function SystemPulseBanner({
  totalTables,
  activeTablesCount,
  stagnatedCount,
  avgReadWriteRatio,
}: SystemPulseBannerProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="Monitored DB Tables"
        value={`${totalTables} Tables`}
        icon={<Database className="w-4 h-4 text-cyan-400" />}
      />
      <StatCard
        title="Active Cadence"
        value={`${activeTablesCount} / ${totalTables} Active`}
        icon={<Radio className="w-4 h-4 text-emerald-400" />}
      />
      <StatCard
        title="Stagnated Subsystems"
        value={`${stagnatedCount} Stagnated`}
        icon={<AlertTriangle className="w-4 h-4 text-amber-400" />}
      />
      <StatCard
        title="Read / Write Ratio"
        value={avgReadWriteRatio}
        icon={<Clock className="w-4 h-4 text-purple-400" />}
      />
    </div>
  );
}
