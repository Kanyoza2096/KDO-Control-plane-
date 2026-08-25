import React, { useState } from 'react';
import { 
  Globe, 
  Clock, 
  Filter, 
  RefreshCw, 
  CheckCircle2, 
  SlidersHorizontal,
  Server,
  Activity,
  Zap
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useStore } from '../../store/useStore';
import { OrbitalRadarRing } from './LiveSystemIndicators';

interface EnterpriseFilterBarProps {
  onFilterChange?: (filters: { region: string; timeframe: string; status: string; query: string }) => void;
  showSearch?: boolean;
  searchPlaceholder?: string;
  className?: string;
}

export function EnterpriseFilterBar({ 
  onFilterChange, 
  showSearch = true, 
  searchPlaceholder = "Filter metrics, telemetry, or trace IDs...",
  className 
}: EnterpriseFilterBarProps) {
  const { showToast } = useStore();
  const [region, setRegion] = useState('Global Edge (32 Zones)');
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
      showToast('Telemetry stream refreshed across all edge clusters.');
    }, 600);
  };

  return (
    <div className={cn(
      "flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-2xl bg-slate-950/80 border border-white/10 backdrop-blur-md font-mono text-xs shadow-lg",
      className
    )}>
      {/* Search & Text Filter */}
      {showSearch && (
        <div className="flex-1 min-w-[220px] relative flex items-center gap-2">
          <div className="relative flex-1">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-cyan-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-slate-900/90 border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-all"
            />
          </div>
          <div className="hidden sm:block">
            <OrbitalRadarRing size={28} />
          </div>
        </div>
      )}

      {/* Selectors Group */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Region selector */}
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900 border border-white/10 text-slate-300">
          <Globe className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
          <select 
            value={region} 
            onChange={(e) => handleRegionChange(e.target.value)}
            className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer pr-1"
          >
            <option value="Global Edge (32 Zones)" className="bg-slate-950 text-slate-200">Global Edge (32 Zones)</option>
            <option value="us-east-1 (N. Virginia)" className="bg-slate-950 text-slate-200">us-east-1 (N. Virginia)</option>
            <option value="eu-central-1 (Frankfurt)" className="bg-slate-950 text-slate-200">eu-central-1 (Frankfurt)</option>
            <option value="ap-northeast-1 (Tokyo)" className="bg-slate-950 text-slate-200">ap-northeast-1 (Tokyo)</option>
          </select>
        </div>

        {/* Timeframe Pill Buttons */}
        <div className="flex items-center p-0.5 rounded-xl bg-slate-900 border border-white/10">
          {['1m', '5m', '15m', '1h', '24h'].map((tf) => (
            <button
              key={tf}
              onClick={() => handleTimeframeChange(tf)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                timeframe === tf 
                  ? "bg-cyan-500 text-slate-950 font-extrabold shadow" 
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              {tf}
            </button>
          ))}
        </div>

        {/* Status Dropdown */}
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900 border border-white/10 text-slate-300">
          <Activity className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer pr-1"
          >
            <option value="all" className="bg-slate-950 text-slate-200">All Statuses</option>
            <option value="nominal" className="bg-slate-950 text-emerald-400">Nominal / Healthy</option>
            <option value="degraded" className="bg-slate-950 text-amber-400">Degraded / Warning</option>
            <option value="critical" className="bg-slate-950 text-red-400">Critical / Emergency</option>
          </select>
        </div>

        {/* Manual Refresh Button */}
        <button
          onClick={handleRefresh}
          className="p-1.5 rounded-xl bg-slate-900 border border-white/10 hover:border-cyan-500/40 text-slate-400 hover:text-cyan-300 transition-all cursor-pointer"
          title="Refresh live telemetry stream"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin text-cyan-400")} />
        </button>
      </div>
    </div>
  );
}
