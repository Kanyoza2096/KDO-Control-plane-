import { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ShieldCheck, Lock, Key, Cpu, RefreshCw, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { useStore } from '../../store/useStore';

interface ZeroTrustState {
  mtlsStrict: boolean | null;
  hardwareKeyOnly: boolean | null;
  jwtFirewall: boolean | null;
  keyRotationSeconds: number | null;
  keyRotationIntervalSeconds: number | null;
  observedAt: string | null;
}

const unknownState: ZeroTrustState = {
  mtlsStrict: null,
  hardwareKeyOnly: null,
  jwtFirewall: null,
  keyRotationSeconds: null,
  keyRotationIntervalSeconds: null,
  observedAt: null,
};

function boolValue(payload: any, ...keys: string[]): boolean | null {
  for (const key of keys) {
    if (typeof payload?.[key] === 'boolean') return payload[key];
  }
  return null;
}

function numberValue(payload: any, ...keys: string[]): number | null {
  for (const key of keys) {
    const value = payload?.[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return null;
}

function stateLabel(value: boolean | null): string {
  if (value === true) return 'ENABLED';
  if (value === false) return 'DISABLED';
  return 'UNKNOWN';
}

export function ZeroTrustControls() {
  const { showToast } = useStore();
  const [state, setState] = useState<ZeroTrustState>(unknownState);
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await api.getGuardianStatus();
      const source = payload?.zeroTrust ?? payload?.zero_trust ?? payload?.security ?? payload;
      setState({
        mtlsStrict: boolValue(source, 'mtlsStrict', 'mtls_strict', 'strictMtls', 'strict_mtls'),
        hardwareKeyOnly: boolValue(source, 'hardwareKeyOnly', 'hardware_key_only', 'hardwareKeysRequired', 'hardware_keys_required'),
        jwtFirewall: boolValue(source, 'jwtFirewall', 'jwt_firewall', 'jwtSignatureFirewall', 'jwt_signature_firewall'),
        keyRotationSeconds: numberValue(source, 'keyRotationSeconds', 'key_rotation_seconds', 'keyRotationRemainingSeconds', 'key_rotation_remaining_seconds'),
        keyRotationIntervalSeconds: numberValue(source, 'keyRotationIntervalSeconds', 'key_rotation_interval_seconds'),
        observedAt: source?.observedAt ?? source?.observed_at ?? payload?.observedAt ?? payload?.observed_at ?? null,
      });
    } catch {
      setState(unknownState);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
    const interval = setInterval(() => void loadState(), 15000);
    return () => clearInterval(interval);
  }, [loadState]);

  const handleRotateKeysNow = async () => {
    setRotating(true);
    try {
      const result = await runGovernedCommand('guardian.lockdown');
      if (!result.ok) throw new Error(result.message);
      showToast(result.message || 'Key rotation command accepted; refresh for backend evidence.');
      await loadState();
    } catch (err: any) {
      showToast(`Key rotation failed: ${err?.message || 'backend error'}`);
    } finally {
      setRotating(false);
    }
  };

  const controlState = loading ? 'LOADING' : (state.mtlsStrict !== null || state.hardwareKeyOnly !== null || state.jwtFirewall !== null ? 'BACKEND OBSERVED' : 'UNKNOWN');

  return (
    <Card className="space-y-4 font-mono text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white tracking-wide uppercase">Zero-Trust Policy Enforcer</h3>
        </div>
        <Badge variant={controlState === 'BACKEND OBSERVED' ? 'cyan' : 'default'} size="sm" liveDot={controlState === 'BACKEND OBSERVED'}>
          {controlState}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-emerald-400" />Strict mTLS SPIFFE/SPIRE</span>
            <Badge variant={state.mtlsStrict === true ? 'success' : state.mtlsStrict === false ? 'error' : 'default'} size="sm">{stateLabel(state.mtlsStrict)}</Badge>
          </div>
          <p className="text-[11px] text-slate-400">Status is shown only when the Guardian backend reports the policy state.</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 flex items-center gap-1.5"><Key className="w-3.5 h-3.5 text-cyan-400" />HSM Ephemeral Keys</span>
            <span className="text-cyan-300 font-bold">{state.keyRotationSeconds == null ? 'UNKNOWN' : `${state.keyRotationSeconds}s`}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-400">{state.keyRotationIntervalSeconds == null ? 'Rotation interval not reported' : `Backend interval: ${state.keyRotationIntervalSeconds}s`}</span>
            <Button size="sm" variant="secondary" disabled={rotating} onClick={handleRotateKeysNow} leftIcon={<RefreshCw className="w-3 h-3" />}>{rotating ? 'Requesting…' : 'Rotate Now'}</Button>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-amber-400" />FIPS 140-3 Hardware Keys</span>
            <Badge variant={state.hardwareKeyOnly === true ? 'success' : state.hardwareKeyOnly === false ? 'error' : 'default'} size="sm">{stateLabel(state.hardwareKeyOnly)}</Badge>
          </div>
          <p className="text-[11px] text-slate-400">No local toggle is exposed; policy changes require an authoritative governed command.</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />JWT Signature Firewall</span>
            <Badge variant={state.jwtFirewall === true ? 'success' : state.jwtFirewall === false ? 'error' : 'default'} size="sm">{stateLabel(state.jwtFirewall)}</Badge>
          </div>
          <p className="text-[11px] text-slate-400">Policy status remains UNKNOWN when the backend does not expose the underlying control.</p>
        </div>
      </div>

      {state.observedAt && <div className="text-[10px] text-slate-500">Observed: {state.observedAt}</div>}
    </Card>
  );
}
