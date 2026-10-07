import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { PulseHeader } from './PulseHeader';
import { SystemPulseBanner } from './SystemPulseBanner';
import { TableActivityTable } from './TableActivityTable';
import { StagnatedSubsystems } from './StagnatedSubsystems';
import { AlertHistory } from './AlertHistory';
import { StagnationThresholds } from './StagnationThresholds';
import { TableActivity, StagnatedSubsystem, PulseAlert } from './types';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function PulsePage() {
  const { showToast } = useStore();
  const [maxIdleSec, setMaxIdleSec] = useState<number | null>(null);
  const [maxWriteLagMs, setMaxWriteLagMs] = useState<number | null>(null);
  const [tables, setTables] = useState<TableActivity[]>([]);
  const [stagnated, setStagnated] = useState<StagnatedSubsystem[]>([]);
  const [alerts, setAlerts] = useState<PulseAlert[]>([]);
  const [hasPulseData, setHasPulseData] = useState(false);

  const loadData = async () => {
    try {
      const tblRes = await api.getPulseTables();
      const pulseStatus: any = await api.getPulseStatus().catch(() => null);
      const thresholdSource = pulseStatus?.thresholds ?? pulseStatus?.data?.thresholds ?? pulseStatus?.config?.thresholds ?? pulseStatus?.data?.config?.thresholds;
      const idleThreshold = thresholdSource?.maxIdleSec ?? thresholdSource?.max_idle_sec;
      const lagThreshold = thresholdSource?.maxWriteLagMs ?? thresholdSource?.max_write_lag_ms;
      if (typeof idleThreshold === 'number') setMaxIdleSec(idleThreshold);
      if (typeof lagThreshold === 'number') setMaxWriteLagMs(lagThreshold);

      if (tblRes?.tables) {
        setHasPulseData(true);
        setTables(
          tblRes.tables.map((t: any) => ({
            tableName: t.name,
            readsPerSec: typeof t.reads === 'number' ? t.reads : null,
            writesPerSec: typeof t.writes === 'number' ? t.writes : null,
            deletesPerSec: typeof t.deletes === 'number' ? t.deletes : null,
            lastActivity: t.lastActivity ?? t.last_activity ?? (t.updated_at ? String(t.updated_at) : '—'),
            status: t.status === 'active' ? 'active' : t.status === 'stagnated' ? 'stagnated' : t.status === 'idle' ? 'idle' : 'unknown',
          }))
        );
      }

      const stagRes = await api.getPulseStagnated();
      if (stagRes?.stagnated) {
        setStagnated(
          stagRes.stagnated.map((s: any, idx: number) => ({
            id: `sub-${idx}`,
            name: s.name,
            idleDurationSec: typeof s.idleDurationSec === 'number' ? s.idleDurationSec : typeof s.idle_duration_sec === 'number' ? s.idle_duration_sec : null,
            thresholdSec: typeof s.thresholdSec === 'number' ? s.thresholdSec : typeof s.threshold_sec === 'number' ? s.threshold_sec : null,
            lastHeartbeat: s.lastHeartbeat ?? s.last_heartbeat ?? (s.updated_at ? String(s.updated_at) : '—'),
            status: s.status === 'critical' ? 'critical' : s.status === 'warning' ? 'warning' : 'unknown',
          }))
        );
      }

      const altRes = await api.getPulseAlerts();
      if (altRes?.alerts) {
        setAlerts(
          altRes.alerts.map((a: any) => ({
            id: a.id,
            timestamp: a.timestamp,
            severity: a.severity,
            subsystem: a.subsystem,
            message: a.message,
          }))
        );
      }
    } catch (err: any) {
      console.error('Error loading pulse data from engine:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateThresholds = async (idleSec: number, writeLagMs: number) => {
    setMaxIdleSec(idleSec);
    setMaxWriteLagMs(writeLagMs);
    try {
      const result = await runGovernedCommand('pulse.thresholds.update', { maxIdleSec: idleSec, maxWriteLagMs: writeLagMs });
      if (!result.ok) throw new Error(result.message);
      showToast('Stagnation thresholds synchronized with backend engine.');
    } catch (err: any) {
      showToast(`Threshold update failed: ${err.message}`);
    }
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['pulse', 'live']}
        fetcher={() => api.getPulseStatus()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <PulseHeader
        overallStatus={
          !hasPulseData
            ? 'unknown'
            : stagnated.length > 0
              ? 'stagnated'
              : 'nominal'
        }
        onRefresh={() => void loadData()}
      />

      <EnterpriseFilterBar searchPlaceholder="Filter database tables, read/write ratios, or stagnated worker threads..." />

      <SystemPulseBanner
        totalTables={tables.length}
        activeTablesCount={tables.filter((t) => t.status === 'active').length}
        stagnatedCount={stagnated.length}
        avgReadWriteRatio={(() => {
          const readValues = tables.map((t) => Number(t.readsPerSec)).filter((v) => Number.isFinite(v));
          const writeValues = tables.map((t) => Number(t.writesPerSec)).filter((v) => Number.isFinite(v));
          if (!readValues.length || !writeValues.length) return '—';
          const reads = readValues.reduce((sum, v) => sum + v, 0);
          const writes = writeValues.reduce((sum, v) => sum + v, 0);
          return writes > 0 ? `${(reads / writes).toFixed(1)} : 1` : '—';
        })()}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <TableActivityTable tables={tables} />
          <AlertHistory alerts={alerts} />
        </div>

        <div className="space-y-5">
          <StagnatedSubsystems subsystems={stagnated} />
          {maxIdleSec != null && maxWriteLagMs != null ? (
            <StagnationThresholds
              maxIdleSec={maxIdleSec}
              setMaxIdleSec={(val) => handleUpdateThresholds(val, maxWriteLagMs)}
              maxWriteLagMs={maxWriteLagMs}
              setMaxWriteLagMs={(val) => handleUpdateThresholds(maxIdleSec, val)}
            />
          ) : (
            <div className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.04] p-4 text-xs text-slate-400">
              Stagnation thresholds are not exposed by the authoritative backend. Controls remain unavailable rather than displaying assumed values.
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
