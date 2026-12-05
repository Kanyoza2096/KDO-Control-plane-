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
import { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { ArrowRight, ShieldCheck } from 'lucide-react';

function GuardianConversationHandoff() {
  const handoff = useStore((state) => state.guardianConversationHandoff);
  const clearHandoff = useStore((state) => state.setGuardianConversationHandoff);
  const showToast = useStore((state) => state.showToast);
  const [instruction, setInstruction] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  useEffect(() => {
    if (!handoff?.instruction) return;
    setInstruction(handoff.instruction);
    setOutcome(null);
    clearHandoff(null);
  }, [handoff, clearHandoff]);
  if (!instruction) return null;
  const launchScan = async () => {
    if (busy) return;
    setBusy(true); setOutcome(null);
    try {
      const result = await runGovernedCommand('guardian.scan');
      if (!result.ok) throw new Error(result.message);
      setOutcome('Guardian scan request: ' + result.lifecycle + ' · verification: ' + (result.verification || 'pending') + (result.transactionId ? ' · TX ' + result.transactionId : ''));
      showToast('Governed Guardian scan request submitted.');
    } catch (error: any) {
      setOutcome(error?.message || 'Guardian scan could not be submitted.');
      showToast('Guardian scan failed: ' + (error?.message || 'backend error'));
    } finally { setBusy(false); }
  };
  return (
    <Card variant="glass" className="mb-4 border border-cyan-500/20 p-4 space-y-3">
      <div className="flex items-center gap-2 text-cyan-200 font-semibold"><ShieldCheck className="h-4 w-4" /> AI Chat investigation context</div>
      <p className="text-xs text-slate-400">Review these advisory notes. They are not security findings or authorization. Launching a scan is a separate workspace-governed action; no blocklist or lockdown changes are made.</p>
      <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950/70 p-3 text-xs text-slate-300 font-sans">{instruction}</pre>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => void launchScan()} disabled={busy} variant="primary" leftIcon={<ArrowRight className="h-3.5 w-3.5" />}>{busy ? 'Submitting governed scan…' : 'Launch governed Guardian scan'}</Button>
        <Button onClick={() => setInstruction('')} disabled={busy} variant="outline">Dismiss context</Button>
      </div>
      {outcome && <p role="status" className="text-xs text-cyan-200 break-words">{outcome}</p>}
    </Card>
  );
}


export function GuardianPage() {
  return (
    <PageContainer>
      <div className="kdo-guardian-page">
        <GuardianConversationHandoff />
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
