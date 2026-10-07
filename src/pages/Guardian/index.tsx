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
      <EvidencePageChrome
        eyebrow="SECURITY / GUARDIAN"
        title="GUARDIAN COMMAND"
        description="Security posture is rendered from backend evidence. Absence of evidence never implies a clean system."
        source="GET /guardian/status + issues"
        state="UNKNOWN"
      />
      <GuardianHeader />

      <EnterpriseFilterBar searchPlaceholder="Filter security threats, WAF blocklists, IP addresses or attack vectors..." />

      {/* Top 4 Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GuardianStats />
      </div>

      {/* Zero Trust & IP Blocklist Matrix Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <IPBlocklistMatrix />
        <ZeroTrustControls />
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Animated Threat Level Gauge */}
        <BentoItem span="tall-3">
          <ThreatGauge />
        </BentoItem>

        {/* Security Event Timeline */}
        <BentoItem span="tall-3">
          <SecurityTimeline />
        </BentoItem>

        {/* Live Log Streaming (2x3) */}
        <BentoItem span="hero">
          <LiveLogStreaming />
        </BentoItem>

        {/* Actionable Incident Cards */}
        <BentoItem span="wide-2">
          <IncidentCards />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}

