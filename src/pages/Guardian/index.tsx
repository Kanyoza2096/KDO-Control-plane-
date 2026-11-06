import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { GuardianHeader } from './GuardianHeader';
import { GuardianStats } from './GuardianStats';
import { ThreatGauge } from './ThreatGauge';
import { SecurityTimeline } from './SecurityTimeline';
import { LiveLogStreaming } from './LiveLogStreaming';
import { IncidentCards } from './IncidentCards';
import { IPBlocklistMatrix } from './IPBlocklistMatrix';
import { ZeroTrustControls } from './ZeroTrustControls';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { EvidencePageChrome } from '../../components/evidence/EvidencePageChrome';

export function GuardianPage() {
  return (
    <PageContainer>
      <div className="kdo-guardian-page">
        <EvidencePageChrome
          eyebrow="SECURITY / GUARDIAN"
          title="GUARDIAN COMMAND"
          description="Security posture is rendered from backend evidence. Absence of evidence never implies a clean system."
          source="GET /guardian/status + issues"
          state="UNKNOWN"
        />
        <GuardianHeader />
        <EnterpriseFilterBar searchPlaceholder="Filter security threats, WAF blocklists, IP addresses or attack vectors..." />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <GuardianStats />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <IPBlocklistMatrix />
          <ZeroTrustControls />
        </div>
        <BentoGrid>
          <BentoItem span="tall-3"><ThreatGauge /></BentoItem>
          <BentoItem span="tall-3"><SecurityTimeline /></BentoItem>
          <BentoItem span="hero"><LiveLogStreaming /></BentoItem>
          <BentoItem span="wide-2"><IncidentCards /></BentoItem>
        </BentoGrid>
      </div>
    </PageContainer>
  );
}
