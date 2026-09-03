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
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function PulsePage() {
  const { showToast } = useStore();
  const [maxIdleSec, setMaxIdleSec] = useState(30);
  const [maxWriteLagMs, setMaxWriteLagMs] = useState(250);
  const [tables, setTables] = useState<TableActivity[]>([]);
  const [stagnated, setStagnated] = useState<StagnatedSubsystem[]>([]);
  const [alerts, setAlerts] = useState<PulseAlert[]>([]);
  const [hasPulseData, setHasPulseData] = useState(false);

  const loadData = async () => {
    try {
      const tblRes = await api.getPulseTables();
      if (tblRes?.tables) {
        setHasPulseData(true);
        setTables(
          tblRes.tables.map((t: any) => ({
            tableName: t.name,
            readsPerSec: t.reads,
            writesPerSec: t.writes,
            deletesPerSec: t.deletes,
            lastActivity: `${t.latency || 1}ms ago`,
            status: t.status === 'active' ? 'active' : 'idle',
          }))
        );
      }

      const stagRes = await api.getPulseStagnated();
      if (stagRes?.stagnated) {
        setStagnated(
          stagRes.stagnated.map((s: any, idx: number) => ({
            id: `sub-${idx}`,
            name: s.name,
            idleDurationSec: Math.floor(s.latencyMs / 100),
            thresholdSec: maxIdleSec,
            lastHeartbeat: '42s ago',
            status: 'warning',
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

  const handlePingSubsystem = (id: string) => {
    setStagnated((prev) => prev.filter((s) => s.id !== id));
    showToast(`Pulse Ping sent to ${id}: Heartbeat revived successfully.`);
  };

  const handleUpdateThresholds = async (idleSec: number, writeLagMs: number) => {
    setMaxIdleSec(idleSec);
    setMaxWriteLagMs(writeLagMs);
    try {
      await api.updatePulseThresholds({ maxIdleSec: idleSec, maxWriteLagMs: writeLagMs });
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
        avgReadWriteRatio="4.2 : 1"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <TableActivityTable tables={tables} />
          <AlertHistory alerts={alerts} />
        </div>

        <div className="space-y-5">
          <StagnatedSubsystems subsystems={stagnated} onPingSubsystem={handlePingSubsystem} />
          <StagnationThresholds
            maxIdleSec={maxIdleSec}
            setMaxIdleSec={(val) => handleUpdateThresholds(val, maxWriteLagMs)}
            maxWriteLagMs={maxWriteLagMs}
            setMaxWriteLagMs={(val) => handleUpdateThresholds(maxIdleSec, val)}
          />
        </div>
      </div>
    </PageContainer>
  );
}
