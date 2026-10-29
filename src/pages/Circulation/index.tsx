import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { CirculationHeader } from './CirculationHeader';
import { FlowScoreGauge } from './FlowScoreGauge';
import { BlockagesList } from './BlockagesList';
import { CirculationHistoryChart } from './CirculationHistoryChart';
import { BlockageItem, CirculationMetric } from './types';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { ConfirmDialog } from '../../components/system/ConfirmDialog';
import { confirmAction } from '../../store/useConfirmStore';

export function CirculationPage() {
  const { showToast } = useStore();
  const [isHealing, setIsHealing] = useState(false);
  const [hasSnapshot, setHasSnapshot] = useState(false);
  const [confirmHeal, setConfirmHeal] = useState(false);
  const [flowScore, setFlowScore] = useState<number | null>(null);
  const [eventBusStatus, setEventBusStatus] = useState<'flowing' | 'blocked' | 'unknown'>('unknown');
  const [dbStatus, setDbStatus] = useState<'writing' | 'failing' | 'unknown'>('unknown');
  const [servicesHealth, setServicesHealth] = useState<{ healthy: number; total: number } | null>(null);
  const [blockages, setBlockages] = useState<BlockageItem[]>([]);
  const [historyData, setHistoryData] = useState<CirculationMetric[]>([]);

  const loadData = async () => {
    try {
      const snapRes = await api.getCirculationSnapshot();
      if (snapRes?.snapshot) {
        setHasSnapshot(true);
        setFlowScore(snapRes.snapshot.flow_score ?? null);
        setEventBusStatus(snapRes.snapshot.event_bus_flowing ? 'flowing' : 'blocked');
        setDbStatus(snapRes.snapshot.database_writing ? 'writing' : 'failing');
        setServicesHealth({
          healthy: snapRes.snapshot.services_healthy ?? 0,
          total: snapRes.snapshot.services_total ?? 0,
        });
      }

      const blkRes = await api.getCirculationBlockages();
      if (blkRes?.blockages) {
        setBlockages(
          blkRes.blockages.map((b: any) => ({
            id: b.id,
            subsystem: b.location != null ? String(b.location) : 'UNKNOWN',
            severity: b.severity || 'warning',
            description: b.description != null ? String(b.description) : 'Backend reported a blockage without a description',
            blockedAt: b.blockedAt != null ? String(b.blockedAt) : (b.detectedAt != null ? String(b.detectedAt) : 'UNKNOWN'),
            impactScore: typeof b.impactScore === 'number' ? b.impactScore : null,
            autoHealable: typeof b.auto_healable === 'boolean' ? b.auto_healable : false,
          }))
        );
      }

      const histRes = await api.getCirculationHistory();
      if (histRes?.snapshots) {
        setHistoryData(
          histRes.snapshots.map((s: any) => ({
            time: new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            flowScore: s.flow_score,
            eventRate: s.event_bus_flowing ? 1 : 0,
            dbLatency: s.database_writing ? 1 : 0,
          }))
        );
      }
    } catch (err: any) {
      console.error('Error fetching circulation data from engine:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleAutoHeal = async () => {
    setConfirmHeal(false);
    setIsHealing(true);
    try {
      const firstBlockage = blockages[0];
      if (firstBlockage) {
        const result = await runGovernedCommand('circulation.heal', { blockage_id: firstBlockage.id });
        if (!result.ok) throw new Error(result.message);
      } else {
        const result = await runGovernedCommand('circulation.check');
        if (!result.ok) throw new Error(result.message);
      }
      await loadData();
      showToast('Heal command accepted — re-check snapshot for effect');
    } catch (err: any) {
      showToast(`Auto-Heal Failed: ${err.message}`);
    } finally {
      setIsHealing(false);
    }
  };

  const handleClearBlockage = async (id: string) => {
    const ok = await confirmAction({
      title: 'Clear blockage',
      body: `Send heal for blockage ${id} to the backend?`,
      confirmLabel: 'Heal',
      danger: true,
      minRole: 'operator',
    });
    if (!ok) return;
    try {
      const result = await runGovernedCommand('circulation.heal', { blockage_id: id });
      if (!result.ok) throw new Error(result.message);
      await loadData();
      showToast(`Blockage ${id} flushed by engine.`);
    } catch (err: any) {
      showToast(`Failed to clear blockage: ${err.message}`);
    }
  };

  return (
    <PageContainer>
      <CirculationHeader hasSnapshot={hasSnapshot} blockageCount={blockages.length}
        onAutoHeal={handleAutoHeal}
        isHealing={isHealing}
        hasBlockages={blockages.length > 0}
      />

      <EnterpriseFilterBar searchPlaceholder="Filter circulation pipelines, blockages, or event stream buffers..." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <FlowScoreGauge
          flowScore={flowScore}
          eventBusStatus={eventBusStatus}
          dbStatus={dbStatus}
          servicesHealth={servicesHealth}
        />

        <div className="lg:col-span-2 space-y-5">
          <BlockagesList blockages={blockages} onClearBlockage={handleClearBlockage} />
          <CirculationHistoryChart data={historyData} />
        </div>
      </div>
    
      <ConfirmDialog
        open={confirmHeal}
        title="Heal circulation blockage"
        body="This sends a real heal command to the Kanyoza backend. Only confirm if you intend to mutate production circulation state."
        confirmLabel="Run heal"
        danger
        loading={isHealing}
        onCancel={() => setConfirmHeal(false)}
        onConfirm={() => { void handleAutoHeal(); }}
      />
    </PageContainer>
  );
}