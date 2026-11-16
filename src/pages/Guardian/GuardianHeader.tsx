import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { ShieldAlert, Lock, Zap, RotateCcw } from 'lucide-react';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { api } from '../../lib/apiClient';
import { useEffect, useState } from 'react';
import { OperationalActivityIndicator } from '../../components/ui/OperationalActivityIndicator';

export function GuardianHeader() {
  const { showToast, addActivity } = useStore();
  const [threatLevel, setThreatLevel] = useState<number | null>(null);
  const [activeOperation, setActiveOperation] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const payload = await api.getGuardianStatus();
        const value = payload?.threat_level ?? payload?.threatLevel ?? payload?.score;
        if (active && typeof value === 'number' && Number.isFinite(value)) setThreatLevel(value);
      } catch {
        if (active) setThreatLevel(null);
      }
    };
    void load();
    const interval = setInterval(() => void load(), 15000);
    return () => { active = false; clearInterval(interval); };
  }, []);

  const handleEnforceZeroTrust = async () => {
    setActiveOperation(true);
    try {
      const res = await runGovernedCommand('guardian.lockdown');
      if (!res.ok) throw new Error(res.message);
      addActivity({
        source: 'guardian',
        type: 'warning',
        message: 'Autonomous lockdown activated: All ephemeral session keys rotated via backend',
        metadata: { command: 'ZERO_TRUST_LOCKDOWN' }
      });
      showToast(res.message || 'Zero-Trust Lockdown Enforced: Session keys rotated.');
    } catch (err: any) {
      showToast(`Lockdown failed: ${err.message}`);
    } finally {
      setActiveOperation(false);
    }
  };

  const handleFlushBlocklists = async () => {
    setActiveOperation(true);
    try {
      const res = await runGovernedCommand('guardian.security_scan');
      if (!res.ok) throw new Error(res.message);
      showToast('Flushed Edge Proxy WAF IP Blocklists and re-scanned endpoints.');
    } catch (err: any) {
      showToast(`Flush failed: ${err.message}`);
    } finally {
      setActiveOperation(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-emerald-400" />
            GUARDIAN SENTRY MATRIX
          </h1>
          <OperationalActivityIndicator active={activeOperation} available={activeOperation || threatLevel !== null} label="Guardian operation" activeLabel="PROCESSING" idleLabel="MONITORING" /><Badge variant={threatLevel == null ? 'default' : threatLevel > 50 ? 'error' : 'success'} liveDot={threatLevel != null}>
            {threatLevel == null ? 'DEFENSE UNKNOWN' : threatLevel > 50 ? 'ELEVATED DEFENSE' : 'SURVEILLANCE ACTIVE'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          eBPF Deep Packet Inspection, Adversarial Prompt Filtering &amp; Real-Time Honeypot Sentinel
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={handleFlushBlocklists}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Flush Blocklists
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={handleEnforceZeroTrust}
          leftIcon={<Lock className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Zero-Trust Lockdown
        </Button>
      </div>
    </div>
  );
}
