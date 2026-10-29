import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { ReflexesHeader } from './ReflexesHeader';
import { LockdownStatusCard } from './LockdownStatusCard';
import { ReflexTriggerHistory } from './ReflexTriggerHistory';
import { BlockedActionsList } from './BlockedActionsList';
import { InstantResponseLog } from './InstantResponseLog';
import { LockdownMode, ReflexTrigger, BlockedAction, InstantResponseItem } from './types';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function ReflexesPage() {
  const { showToast } = useStore();
  const [lockdownMode, setLockdownMode] = useState<LockdownMode>('NORMAL');
  const [triggers, setTriggers] = useState<ReflexTrigger[]>([]);
  const [blockedActions, setBlockedActions] = useState<BlockedAction[]>([]);
  const [responseLogs, setResponseLogs] = useState<InstantResponseItem[]>([]);

  const loadData = async () => {
    try {
      const gRes = await api.getGuardianStatus();
      if (gRes?.mode) {
        setLockdownMode(gRes.mode as LockdownMode);
      }

      const blkRes = await api.getGuardianIssues();
      if (blkRes?.blockedActions) {
        setBlockedActions(
          blkRes.blockedActions.map((b: any) => ({
            id: b.id,
            actor: `${b.actor} (${b.endpoint})`,
            endpoint: b.endpoint,
            reason: b.reason,
            blockedAt: b.blockedAt,
            riskScore: b.riskScore,
          }))
        );
      }

      const trgRes = await api.getReflexTriggers();
      if (trgRes?.triggers) {
        setTriggers(
          trgRes.triggers.map((t: any) => ({
            id: t.id,
            ruleName: t.rule,
            triggerEvent: `Execution threshold breached (${t.count} hits)`,
            actionTaken: t.action,
            latencyMs: t.latencyMs,
            timestamp: t.timestamp,
            status: 'executed',
          }))
        );
      }

      if (trgRes?.instantLogs) {
        setResponseLogs(
          trgRes.instantLogs.map((l: any) => ({
            id: l.id,
            time: l.timestamp,
            event: `${l.action}: ${l.detail}`,
            subsystem: 'GUARDIAN_INTERCEPTOR',
            reactionTime: l.reactionTime ?? '—',
          }))
        );
      }
    } catch (err) {
      console.error('Error fetching guardian reflex data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleModeChange = async (mode: LockdownMode) => {
    setLockdownMode(mode);
    try {
      const result = await runGovernedCommand('autonomy.mode.set', { mode });
      if (!result.ok) throw new Error(result.message);
      showToast(`Guardian lockdown mode updated to ${mode}`);
    } catch (err: any) {
      showToast(`Failed to update mode: ${err.message}`);
    }
  };

  const handleTriggerEmergencyLockdown = async () => {
    await handleModeChange('FULL_LOCKDOWN');
    showToast('EMERGENCY LOCKDOWN ENGAGED: All non-whitelisted ingress ports isolated by Guardian.');
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['reflexes', 'live']}
        fetcher={() => api.getOrganismHands()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <ReflexesHeader lockdownMode={lockdownMode} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <LockdownStatusCard
          lockdownMode={lockdownMode}
          setLockdownMode={handleModeChange}
          onTriggerEmergencyLockdown={handleTriggerEmergencyLockdown}
        />

        <div className="lg:col-span-2 space-y-5">
          <ReflexTriggerHistory triggers={triggers} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <BlockedActionsList blockedActions={blockedActions} />
            <InstantResponseLog logs={responseLogs} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}