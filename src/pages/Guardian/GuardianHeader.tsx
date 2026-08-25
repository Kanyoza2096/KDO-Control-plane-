import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { ShieldAlert, Lock, Zap, RotateCcw } from 'lucide-react';
import { api } from '../../lib/apiClient';

export function GuardianHeader() {
  const { threatLevel, showToast, addActivity } = useStore();

  const handleEnforceZeroTrust = async () => {
    try {
      const res = await api.setLockdownMode('FULL_LOCKDOWN');
      addActivity({
        source: 'guardian',
        type: 'ZERO_TRUST_LOCKDOWN',
        message: 'Autonomous lockdown activated: All ephemeral session keys rotated via backend',
        status: 'warning'
      });
      showToast(res.message || 'Zero-Trust Lockdown Enforced: Session keys rotated.');
    } catch (err: any) {
      showToast(`Lockdown failed: ${err.message}`);
    }
  };

  const handleFlushBlocklists = async () => {
    try {
      await api.triggerSecurityScan();
      showToast('Flushed Edge Proxy WAF IP Blocklists and re-scanned endpoints.');
    } catch (err: any) {
      showToast(`Flush failed: ${err.message}`);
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
          <Badge variant={threatLevel > 50 ? 'error' : 'success'} liveDot>
            {threatLevel > 50 ? 'ELEVATED DEFENSE' : 'SURVEILLANCE ACTIVE'}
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
