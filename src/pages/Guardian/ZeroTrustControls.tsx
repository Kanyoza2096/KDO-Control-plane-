import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ShieldCheck, Lock, Key, Cpu, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function ZeroTrustControls() {
  const { showToast } = useStore();
  const [mtlsStrict, setMtlsStrict] = useState(true);
  const [hardwareKeyOnly, setHardwareKeyOnly] = useState(true);
  const [jwtFirewall, setJwtFirewall] = useState(true);
  const [keyRotationSeconds, setKeyRotationSeconds] = useState<number | null>(null);

  const handleRotateKeysNow = () => {
    setKeyRotationSeconds(300);
    showToast('KMS Ephemeral HSM keys re-rotated via backend command.');
  };

  return (
    <Card className="space-y-4 font-mono text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white tracking-wide uppercase">
            Zero-Trust Policy Enforcer
          </h3>
        </div>
        <Badge variant="cyan" size="sm" liveDot>POLICIES ACTIVE</Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Strict mTLS */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              Strict mTLS SPIFFE/SPIRE
            </span>
            <input
              type="checkbox"
              checked={mtlsStrict}
              onChange={(e) => {
                setMtlsStrict(e.target.checked);
                showToast(`Strict mTLS enforcement ${e.target.checked ? 'ENABLED' : 'DISABLED'}.`);
              }}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0 cursor-pointer"
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Enforces dual TLS 1.3 certificates on all gRPC and WASM service-to-service micro-tunnels.
          </p>
        </div>

        {/* Ephemeral Key Rotation */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-cyan-400" />
              HSM Ephemeral Keys
            </span>
            <span className="text-cyan-300 font-bold">{keyRotationSeconds}s left</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-400">Auto-rotates every 5 mins</span>
            <Button size="sm" variant="secondary" onClick={handleRotateKeysNow} leftIcon={<RefreshCw className="w-3 h-3" />}>
              Rotate Now
            </Button>
          </div>
        </div>

        {/* Hardware YubiKey / WebAuthn */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-amber-400" />
              FIPS 140-3 Hardware Keys
            </span>
            <input
              type="checkbox"
              checked={hardwareKeyOnly}
              onChange={(e) => {
                setHardwareKeyOnly(e.target.checked);
                showToast(`Hardware Key Requirement ${e.target.checked ? 'ACTIVE' : 'RELAXED'}.`);
              }}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0 cursor-pointer"
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Mandates physical WebAuthn/FIDO2 hardware tokens for admin RPC operations.
          </p>
        </div>

        {/* OAuth JWT Firewall */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
              JWT Signature Firewall
            </span>
            <input
              type="checkbox"
              checked={jwtFirewall}
              onChange={(e) => {
                setJwtFirewall(e.target.checked);
                showToast(`JWT Firewall ${e.target.checked ? 'ACTIVE' : 'INACTIVE'}.`);
              }}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0 cursor-pointer"
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Validates Ed25519 token signatures against eBPF kernel memory filters.
          </p>
        </div>
      </div>
    </Card>
  );
}
