import React, { useState } from 'react';
import {
  Globe,
  Filter,
  RefreshCw,
  Activity,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useStore } from '../../store/useStore';
import { OrbitalRadarRing } from './LiveSystemIndicators';

interface EnterpriseFilterBarProps {
  onFilterChange?: (filters: { region: string; timeframe: string; status: string; query: string }) => void;
  showSearch?: boolean;
  showRegion?: boolean;
  searchPlaceholder?: string;
  className?: string;
}

export function EnterpriseFilterBar({
  onFilterChange,
  showSearch = true,
  showRegion = true,
  searchPlaceholder = "Filter metrics, telemetry, or trace IDs...",
  className
}: EnterpriseFilterBarProps) {
  const { showToast } = useStore();
  const [region, setRegion] = useState('All Regions');
  const [timeframe, setTimeframe] = useState('15m');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRegionChange = (newRegion: string) => {
    setRegion(newRegion);
    onFilterChange?.({ region: newRegion, timeframe, status, query });
    showToast(`Region filtered: ${newRegion}`);
  };

  const handleTimeframeChange = (tf: string) => {
    setTimeframe(tf);
    onFilterChange?.({ region, timeframe: tf, status, query });
  };

  const handleStatusChange = (st: string) => {
    setStatus(st);
    onFilterChange?.({ region, timeframe, status: st, query });
  };

  const handleQueryChange = (q: string) => {
    setQuery(q);
    onFilterChange?.({ region, timeframe, status, query: q });
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('Filter view refreshed.');
    }, 600);
  };

  return (
    <div className={cn(
      "flex w-full min-w-0 flex-col items-stretch gap-3 rounded-2xl border border-white/10 bg-slate-950/80 p-2.5 font-mono text-xs shadow-lg backdrop-blur-md sm:flex-row sm:flex-wrap sm:items-center sm:justify-between",
      className
    )}>
      {showSearch && (
        <div className="relative flex w-full min-w-0 flex-1 items-center gap-2 sm:min-w-[min(220px,100%)]">
          <div className="relative min-w-0 flex-1">
            <Filter className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cyan-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full min-w-0 rounded-xl border border-white/10 bg-slate-900/90 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="hidden shrink-0 sm:block">
            <OrbitalRadarRing size={28} />
          </div>
        </div>
      )}

      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:max-w-full sm:justify-end">
        {showRegion && (
          <div className="flex min-w-0 max-w-full items-center gap-1 rounded-xl border border-white/10 bg-slate-900 px-2.5 py-2 text-slate-300">
            <Globe className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <select
              value={region}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="w-full min-w-0 max-w-full cursor-pointer bg-transparent pr-1 text-xs text-slate-200 focus:outline-none"
            >
              <option value="All Regions" className="bg-slate-950 text-slate-200">All Regions</option>
            </select>
          </div>
        )}

        <div className="flex min-w-0 max-w-full items-center rounded-xl border border-white/10 bg-slate-900 p-0.5">
          {['1m', '5m', '15m', '1h', '24h'].map((tf) => (
            <button
              key={tf}
              onClick={() => handleTimeframeChange(tf)}
              className={cn(
                "rounded-lg px-2 py-1.5 text-[11px] font-bold transition-all",
                timeframe === tf
                  ? "bg-cyan-500 text-slate-950 font-extrabold shadow"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="flex min-w-0 max-w-full items-center gap-1 rounded-xl border border-white/10 bg-slate-900 px-2.5 py-2 text-slate-300">
          <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="min-w-0 max-w-full cursor-pointer bg-transparent pr-1 text-xs text-slate-200 focus:outline-none"
          >
            <option value="all" className="bg-slate-950 text-slate-200">All Statuses</option>
            <option value="nominal" className="bg-slate-950 text-emerald-400">Nominal / Healthy</option>
            <option value="degraded" className="bg-slate-950 text-amber-400">Degraded / Warning</option>
            <option value="critical" className="bg-slate-950 text-red-400">Critical / Emergency</option>
          </select>
        </div>

        <button
          onClick={handleRefresh}
          className="shrink-0 rounded-xl border border-white/10 bg-slate-900 p-2 text-slate-400 transition-all hover:border-cyan-500/40 hover:text-cyan-300"
          title="Refresh filter view"
          aria-label="Refresh filter view"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin text-cyan-400")} />
        </button>
      </div>
    </div>
  );
}
