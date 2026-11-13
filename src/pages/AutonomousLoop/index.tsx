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

const phases: OODAPhase[] = ['OBSERVE', 'ORIENT', 'DECIDE', 'ACT'];
const breakerStates: CircuitBreaker['status'][] = ['CLOSED', 'OPEN', 'HALF_OPEN'];

function recordsFrom(payload: any, keys: string[]): any[] | null {
  const source = payload?.data ?? payload;
  if (Array.isArray(source)) return source;
  for (const key of keys) if (Array.isArray(source?.[key])) return source[key];
  return null;
}

export function AutonomousLoopPage() {
  const { showToast } = useStore();
  const [currentPhase, setCurrentPhase] = useState<OODAPhase | null>(null);
  const [breakers, setBreakers] = useState<CircuitBreaker[]>([]);
  const [patterns, setPatterns] = useState<LearnedPattern[]>([]);
  const [breakersAvailable, setBreakersAvailable] = useState(false);
  const [patternsAvailable, setPatternsAvailable] = useState(false);
  const [mode, setMode] = useState<AutonomyMode>('UNKNOWN');
  const [modeSource, setModeSource] = useState<'backend' | 'unknown'>('unknown');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pageIsLive, setPageIsLive] = useState(false);

  const loadData = useCallback(async () => {
    setRefreshing(true);
    const [statusRes, loopRes, cbRes, patRes] = await Promise.allSettled([
      api.getAutonomyStatus(),
      api.getAutonomousLoop(),
      api.getCircuitBreakers(),
      api.getLearnedPatterns(),
    ]);
    const failures: string[] = [];

    const statusPayload = statusRes.status === 'fulfilled' ? statusRes.value : null;
    const statusData = statusPayload?.data ?? statusPayload;
    const statusFailed = !statusPayload || statusPayload.ok === false || statusData?.ok === false || typeof statusPayload.error === 'string' || typeof statusData?.error === 'string';
    if (!statusFailed && statusData && typeof statusData === 'object') {
      const rawMode = String(statusData.mode ?? statusData.status ?? '').toUpperCase();
      if (['OBSERVE', 'SUPERVISED', 'AUTONOMOUS', 'EMERGENCY_LOCKDOWN'].includes(rawMode)) {
        setMode(rawMode as AutonomyMode);
        setModeSource('backend');
      } else {
        setMode('UNKNOWN');
        setModeSource('unknown');
        failures.push('recognized autonomy mode');
      }
    } else {
      setMode('UNKNOWN');
      setModeSource('unknown');
      failures.push('autonomy mode');
    }

    const loopPayload = loopRes.status === 'fulfilled' ? loopRes.value : null;
    const loopData = loopPayload?.data ?? loopPayload;
    const loopFailed = !loopPayload || loopPayload.ok === false || loopData?.ok === false || typeof loopPayload.error === 'string' || typeof loopData?.error === 'string';
    if (!loopFailed && loopData && typeof loopData === 'object') {
      const rawPhase = String(loopData.currentPhase ?? loopData.current_phase ?? loopData.phase ?? '').toUpperCase();
      const recognizedPhase = phases.includes(rawPhase as OODAPhase) ? rawPhase as OODAPhase : null;
      setCurrentPhase(recognizedPhase);
      if (!recognizedPhase) failures.push('recognized OODA phase');
    } else {
      setCurrentPhase(null);
      failures.push('OODA phase');
    }

    if (cbRes.status === 'fulfilled' && cbRes.value) {
      const list = recordsFrom(cbRes.value, ['circuitBreakers', 'breakers', 'items']);
      const validList = list !== null && list.every((c: any) => c && typeof c === 'object' && !Array.isArray(c) && (c.id != null || c.name != null));
      const responseFailed = (cbRes.value as any).ok === false || (cbRes.value as any).data?.ok === false || typeof (cbRes.value as any).error === 'string' || typeof (cbRes.value as any).data?.error === 'string';
      setBreakersAvailable(validList && !responseFailed);
      if (!validList || responseFailed) failures.push('valid circuit-breaker evidence');
      if (validList && !responseFailed) setBreakers(list.map((c: any) => ({
        id: String(c.id ?? c.name),
        name: String(c.name ?? c.id),
        status: breakerStates.includes(String(c.status ?? '').toUpperCase() as CircuitBreaker['status'])
          ? String(c.status).toUpperCase() as CircuitBreaker['status'] : 'UNKNOWN',
        tripCount: typeof (c.failureCount ?? c.tripCount) === 'number' ? (c.failureCount ?? c.tripCount) : null,
        lastTripReason: typeof (c.lastTripReason ?? c.reason) === 'string' ? (c.lastTripReason ?? c.reason) : null,
        threshold: typeof c.threshold === 'string' ? c.threshold : typeof c.maxOpsPerMin === 'number' ? `${c.maxOpsPerMin} ops/min` : null,
      })));
    } else {
      setBreakersAvailable(false);
      failures.push('circuit breakers');
    }

    if (patRes.status === 'fulfilled' && patRes.value) {
      const list = recordsFrom(patRes.value, ['patternsLearned', 'patterns', 'items']);
      const validList = list !== null && list.every((p: any) => p && typeof p === 'object' && !Array.isArray(p) && (p.id != null || typeof p.pattern === 'string' || typeof p.name === 'string'));
      const responseFailed = (patRes.value as any).ok === false || (patRes.value as any).data?.ok === false || typeof (patRes.value as any).error === 'string' || typeof (patRes.value as any).data?.error === 'string';
      setPatternsAvailable(validList && !responseFailed);
      if (!validList || responseFailed) failures.push('valid learned-pattern evidence');
      if (validList && !responseFailed) setPatterns(list.map((p: any) => ({
        id: String(p.id ?? p.pattern ?? p.name),
        pattern: String(p.pattern ?? p.name ?? p.id),
        confidence: typeof p.confidence === 'number' ? p.confidence : null,
        weightDelta: typeof p.weightDelta === 'string' ? p.weightDelta : typeof p.appliedTimes === 'number' ? `Applied: ${p.appliedTimes}x` : null,
        lastVerified: typeof (p.lastVerified ?? p.updated_at) === 'string' ? (p.lastVerified ?? p.updated_at) : null,
      })));
    } else {
      setPatternsAvailable(false);
      failures.push('learned patterns');
    }

    setLoadError(failures.length ? `Unavailable backend evidence: ${failures.join(', ')}.` : null);
    setPageIsLive(failures.length === 0);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadData();
    const interval = setInterval(() => void loadData(), 30_000);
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
      <div className="elite-autonomy-page">
        <AutonomousHeader
          mode={mode}
          onModeChange={(m) => { setMode(m); setModeSource(m === 'UNKNOWN' ? 'unknown' : 'backend'); }}
          modeSource={modeSource}
          pageIsLive={pageIsLive && !refreshing}
          busy={busy || refreshing}
        />
        <div className="flex justify-end">
          <button type="button" onClick={() => void loadData()} disabled={refreshing} className="elite-page-refresh">
            {refreshing ? 'Refreshing evidence…' : 'Refresh autonomy evidence'}
          </button>
        </div>
        {loadError && <div className="mt-3"><AwaitingTelemetry error={loadError} /></div>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge variant="default" size="sm">OODA phase: {currentPhase ?? 'UNKNOWN'}</Badge>
          <Badge variant="default" size="sm">Breakers: {breakersAvailable ? breakers.length : 'UNKNOWN'}</Badge>
          <Badge variant="default" size="sm">Patterns: {patternsAvailable ? patterns.length : 'UNKNOWN'}</Badge>
        </div>
        {currentPhase ? <div className="mt-4"><OODALoopVisualizer currentPhase={currentPhase} /></div> : (
          <div className="mt-4"><AwaitingTelemetry label="OODA phase unknown" detail="The backend has not supplied a recognized current phase." /></div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-4">
          <div className="lg:col-span-2">
            {breakersAvailable && breakers.length > 0 ? <CircuitBreakersGrid breakers={breakers} onToggleBreaker={handleToggleBreaker} /> : <AwaitingTelemetry label={breakersAvailable ? 'No circuit-breaker records observed' : 'Circuit-breaker evidence unavailable'} detail={breakersAvailable ? 'The backend returned a valid, empty breaker collection. No sample breaker states are inserted.' : 'The backend did not provide a valid breaker collection. This is not being represented as an empty inventory.'} />}
          </div>
          <div>
            {patternsAvailable && patterns.length > 0 ? <PatternsLearnedList patterns={patterns} /> : <AwaitingTelemetry label={patternsAvailable ? 'No learned-pattern records observed' : 'Learned-pattern evidence unavailable'} detail={patternsAvailable ? 'The backend returned a valid, empty learned-pattern collection. No confidence scores or learning events are inferred locally.' : 'The backend did not provide a valid learned-pattern collection. This is not being represented as an empty inventory.'} />}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

export default AutonomousLoopPage;
