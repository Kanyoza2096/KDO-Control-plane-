import { useEffect } from 'react';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { DirectorHeader } from './DirectorHeader';
import { DirectorStats } from './DirectorStats';
import { SolarSystemOrbit } from './SolarSystemOrbit';
import { SubsystemStatusGrid } from './SubsystemStatusGrid';
import { HealthMetrics } from './HealthMetrics';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { DirectorContractCoverage } from './DirectorContractCoverage';
import { DirectorControlDesk } from './DirectorControlDesk';
import { DirectorOperationalPanels } from './DirectorOperationalPanels';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';

/** Director — auto-loads status/subsystems on mount. */
export function DirectorPage() {
  const setSubsystems = useStore((s) => s.setSubsystems);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const status = await api.getDirectorStatus();
        if (cancelled || !status) return;
        const nodes =
          (status as any)?.subsystems ||
          (status as any)?.nodes ||
          (status as any)?.components ||
          [];
        if (Array.isArray(nodes) && nodes.length) {
          setSubsystems(
            nodes.map((n: any, i: number) => ({
              id: String(n.id ?? n.name ?? i),
              name: String(n.name ?? n.id ?? `node-${i}`),
              code: String(n.code ?? n.kind ?? n.type ?? ''),
              orbitRadius: Number(n.orbitRadius ?? 40 + i * 12),
              speed: Number(n.speed ?? 1),
              status: (n.status ?? 'unknown') as any,
              loadPercentage:
                typeof n.loadPercentage === 'number'
                  ? n.loadPercentage
                  : typeof n.load === 'number'
                    ? n.load
                    : null,
              temperatureC:
                typeof n.temperatureC === 'number'
                  ? n.temperatureC
                  : typeof n.temp === 'number'
                    ? n.temp
                    : null,
              connections:
                typeof n.connections === 'number' ? n.connections : null,
              health: typeof n.health === 'number' ? n.health : null,
              latencyMs:
                typeof n.latencyMs === 'number'
                  ? n.latencyMs
                  : typeof n.latency_ms === 'number'
                    ? n.latency_ms
                    : null,
            }))
          );
        }
      } catch {
        /* keep store */
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [setSubsystems]);

  return (
    <PageContainer>
      <div className="elite-specialist-page elite-director-page">
      <DirectorHeader />
      <ModuleTruthBar source="Director control plane" detail="Executive status and subsystem telemetry are read from the dedicated Director endpoints; unavailable signals remain unknown rather than being inferred." />
      <EnterpriseFilterBar searchPlaceholder="Filter subsystems, tasks, telemetry…" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DirectorStats />
      </div>
      <DirectorContractCoverage />
      <DirectorControlDesk />
      <DirectorOperationalPanels />
      <BentoGrid>
        <BentoItem span="hero">
          <SolarSystemOrbit />
        </BentoItem>
        <BentoItem span="tall-3">
          <SubsystemStatusGrid />
        </BentoItem>
        <BentoItem span="tall-3">
          <HealthMetrics />
        </BentoItem>
      </BentoGrid>
      </div>
    </PageContainer>
  );
}

export default DirectorPage;
