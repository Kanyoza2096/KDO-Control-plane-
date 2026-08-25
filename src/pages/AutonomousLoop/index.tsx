import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { AutonomousHeader } from './AutonomousHeader';
import { OODALoopVisualizer } from './OODALoopVisualizer';
import { CircuitBreakersGrid } from './CircuitBreakersGrid';
import { PatternsLearnedList } from './PatternsLearnedList';
import { OODAPhase, CircuitBreaker, LearnedPattern } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function AutonomousLoopPage() {
  const { showToast } = useStore();
  const [currentPhase, setCurrentPhase] = useState<OODAPhase>('OBSERVE');
  const [breakers, setBreakers] = useState<CircuitBreaker[]>([]);
  const [patterns, setPatterns] = useState<LearnedPattern[]>([]);

  const loadData = async () => {
    try {
      const loopRes = await api.getAutonomousLoop();
      if (loopRes?.currentPhase) {
        setCurrentPhase(loopRes.currentPhase as OODAPhase);
      }

      const cbRes = await api.getCircuitBreakers();
      if (cbRes?.circuitBreakers) {
        setBreakers(
          cbRes.circuitBreakers.map((c: any) => ({
            id: c.id,
            name: c.name,
            status: c.status,
            tripCount: c.failureCount || 0,
            lastTripReason: c.failureCount > 0 ? 'Max Ops/Min Threshold Breached' : 'None',
            threshold: `${c.maxOpsPerMin} ops/min max`,
          }))
        );
      }

      const patRes = await api.getLearnedPatterns();
      if (patRes?.patternsLearned) {
        setPatterns(
          patRes.patternsLearned.map((p: any) => ({
            id: p.id,
            pattern: p.pattern,
            confidence: p.confidence,
            weightDelta: `Applied: ${p.appliedTimes}x`,
            lastVerified: 'Just Now',
          }))
        );
      }
    } catch (err) {
      console.error('Error fetching OODA loop data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(async () => {
      try {
        await api.stepAutonomousLoop();
        await loadData();
      } catch (e) {
        // Ignore loop step errors
      }
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const handleToggleBreaker = async (id: string) => {
    try {
      await api.resetCircuitBreaker(id);
      await loadData();
      showToast(`Circuit breaker ${id} reset to CLOSED state by backend engine.`);
    } catch (err: any) {
      showToast(`Reset failed: ${err.message}`);
    }
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['loop', 'live']}
        fetcher={() => api.getDirectorStatus()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <AutonomousHeader eventsProcessed="14.2M" confidenceScore={98.4} />

      <EnterpriseFilterBar searchPlaceholder="Filter OODA decision phases, circuit breakers, or neural heuristics..." />

      <OODALoopVisualizer currentPhase={currentPhase} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <CircuitBreakersGrid breakers={breakers} onToggleBreaker={handleToggleBreaker} />
        </div>

        <div>
          <PatternsLearnedList patterns={patterns} />
        </div>
      </div>
    </PageContainer>
  );
}
