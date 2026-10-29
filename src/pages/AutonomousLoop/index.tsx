import { useCallback, useEffect, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { AutonomousHeader, type AutonomyMode } from './AutonomousHeader';
import { OODALoopVisualizer } from './OODALoopVisualizer';
import { CircuitBreakersGrid } from './CircuitBreakersGrid';
import { PatternsLearnedList } from './PatternsLearnedList';
import { OODAPhase, CircuitBreaker, LearnedPattern } from './types';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { Badge } from '../../components/ui/Badge';

/**
 * Autonomy governance page.
 * - Mode changes never report success on failure.
 * - Lists empty until backend answers (no fake 14.2M / 98.4%).
 */
export function AutonomousLoopPage() {
  const { showToast } = useStore();
  const [currentPhase, setCurrentPhase] = useState<OODAPhase | null>(null);
  const [breakers, setBreakers] = useState<CircuitBreaker[]>([]);
  const [patterns, setPatterns] = useState<LearnedPattern[]>([]);
  const [mode, setMode] = useState<AutonomyMode>('UNKNOWN');
  const [modeSource, setModeSource] = useState<'backend' | 'unknown'>('unknown');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoadError(null);
    try {
      const [statusRes, loopRes, cbRes, patRes] = await Promise.allSettled([
        api.getAutonomyStatus(),
        api.getAutonomousLoop(),
        api.getCircuitBreakers(),
        api.getLearnedPatterns(),
      ]);

      if (statusRes.status === 'fulfilled' && statusRes.value) {
        const m = (statusRes.value as any).mode ?? (statusRes.value as any).status;
        if (m) {
          setMode(String(m).toUpperCase() as AutonomyMode);
          setModeSource('backend');
        }
      }

      if (loopRes.status === 'fulfilled' && loopRes.value) {
        const phase = (loopRes.value as any).currentPhase ?? (loopRes.value as any).phase;
        if (phase) setCurrentPhase(String(phase).toUpperCase() as OODAPhase);
      }

      if (cbRes.status === 'fulfilled' && cbRes.value) {
        const list =
          (cbRes.value as any).circuitBreakers ??
          (cbRes.value as any).breakers ??
          (cbRes.value as any).items ??
          (Array.isArray(cbRes.value) ? cbRes.value : []);
        setBreakers(
          (list as any[]).map((c: any) => ({
            id: String(c.id ?? c.name),
            name: String(c.name ?? c.id),
            status: (c.status ?? 'CLOSED') as CircuitBreaker['status'],
            tripCount: Number(c.failureCount ?? c.tripCount ?? 0),
            lastTripReason: c.lastTripReason ?? c.reason ?? (c.failureCount > 0 ? 'tripped' : '—'),
            threshold: c.threshold ?? (c.maxOpsPerMin != null ? `${c.maxOpsPerMin} ops/min` : '—'),
          }))
        );
      } else {
        setBreakers([]);
      }

      if (patRes.status === 'fulfilled' && patRes.value) {
        const list =
          (patRes.value as any).patternsLearned ??
          (patRes.value as any).patterns ??
          (patRes.value as any).items ??
          (Array.isArray(patRes.value) ? patRes.value : []);
        setPatterns(
          (list as any[]).map((p: any) => ({
            id: String(p.id ?? p.pattern),
            pattern: String(p.pattern ?? p.name ?? p.id),
            confidence: Number(p.confidence ?? 0),
            weightDelta: p.weightDelta ?? (p.appliedTimes != null ? `Applied: ${p.appliedTimes}x` : '—'),
            lastVerified: p.lastVerified ?? p.updated_at ?? '—',
          }))
        );
      } else {
        setPatterns([]);
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load autonomy state');
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData();
    }, 12_000);
    return () => clearInterval(interval);
  }, [loadData]);

  const handleToggleBreaker = async (id: string) => {
    setBusy(true);
    try {
      const result = await runGovernedCommand('autonomy.circuit_breaker.reset', { breaker_id: id });
      if (!result.ok) throw new Error(result.message);
      showToast(`Circuit breaker ${id} reset requested`);
      await loadData();
    } catch (err: any) {
      showToast(`Breaker reset FAILED: ${err?.message || 'backend error'}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer>
      <AutonomousHeader
        mode={mode}
        onModeChange={(m) => {
          setMode(m);
          setModeSource(m === 'UNKNOWN' ? 'unknown' : 'backend');
        }}
        modeSource={modeSource}
        busy={busy}
      />

      {loadError && (
        <div className="mt-3">
          <AwaitingTelemetry error={loadError} />
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        <Badge variant="default" size="sm">
          OODA phase: {currentPhase ?? '—'}
        </Badge>
        <Badge variant="default" size="sm">
          Breakers: {breakers.length || '—'}
        </Badge>
        <Badge variant="default" size="sm">
          Patterns: {patterns.length || '—'}
        </Badge>
      </div>

      {currentPhase ? (
        <div className="mt-4">
          <OODALoopVisualizer currentPhase={currentPhase} />
        </div>
      ) : (
        !loadError && (
          <div className="mt-4">
            <AwaitingTelemetry
              label="Waiting for the system to report its current step"
              detail="This fills in once the loop runs its first cycle."
            />
          </div>
        )
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-4">
        <div className="lg:col-span-2">
          {breakers.length > 0 ? (
            <CircuitBreakersGrid breakers={breakers} onToggleBreaker={handleToggleBreaker} />
          ) : (
            <AwaitingTelemetry
              label="No circuit breakers yet"
              detail="These appear once the system has monitored a service for a full cycle."
            />
          )}
        </div>
        <div>
          {patterns.length > 0 ? (
            <PatternsLearnedList patterns={patterns} />
          ) : (
            <AwaitingTelemetry
              label="Nothing learned yet"
              detail="The system hasn't seen enough activity to recognise patterns. This fills in as it runs."
            />
          )}
        </div>
      </div>
    </PageContainer>
  );
}

export default AutonomousLoopPage;
