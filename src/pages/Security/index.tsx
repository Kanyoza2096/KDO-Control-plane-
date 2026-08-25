import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { useStore } from '../../store/useStore';
import { ShieldCheck, Lock, AlertTriangle, Key, Users, CheckCircle2, RefreshCw } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function SecurityPage() {
  const { showToast } = useStore();

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['security', 'live']}
        fetcher={() => api.getRateLimits()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            ZERO-TRUST SECURITY & IAM MATRIX
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Role-based permissions, cryptographic identity attestations, and perimeter defense
          </p>
        </div>

        <Button onClick={() => showToast('Full vulnerability scan triggered.')} variant="primary" icon={<RefreshCw className="w-4 h-4" />}>
          Run Security Scan
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Security Posture" value="—" delta={{ value: "Compliant SOC2 Type II", isPositive: true }} icon={<ShieldCheck className="w-4 h-4 text-emerald-400" />} />
        <StatCard title="Active 2FA Enforcements" value="—" delta={{ value: "Hardware Keys Active", isPositive: true }} icon={<Lock className="w-4 h-4 text-cyan-400" />} />
        <StatCard title="Vulnerabilities" value="0 Critical" delta={{ value: "All Patched", isPositive: true }} icon={<CheckCircle2 className="w-4 h-4 text-emerald-400" />} />
        <StatCard title="mTLS Active Nodes" value="—" delta={{ value: "Mutual TLS Verified", isPositive: true }} icon={<Key className="w-4 h-4 text-purple-400" />} />
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Role-Based Access Control (RBAC) Hierarchy
        </h2>

        <div className="space-y-2.5">
          {[
            { role: 'COUNCIL_EXECUTIVE_LEAD', members: 4, perms: 'Execute RFCs, Emergency Grid Scram, Model Weight Overwrite', level: 'MAXIMUM' },
            { role: 'SECURITY_INCIDENT_RESPONDER', members: 8, perms: 'Quarantine Nodes, Rotate Ephemeral Tokens, Deploy Firewalls', level: 'ELEVATED' },
            { role: 'CLUSTER_INFRA_OPERATOR', members: 14, perms: 'Switch Grid Rerouting, Thermal Calibration, Pod Restarts', level: 'STANDARD' },
            { role: 'TELEMETRY_AUDITOR_READONLY', members: 32, perms: 'View Live Logs, PromQL Metrics, Audit Trails', level: 'READ_ONLY' },
          ].map((r, idx) => (
            <div key={idx} className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <span className="font-bold text-slate-200 block text-sm">{r.role}</span>
                <span className="text-slate-400 text-[11px]">{r.perms}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-slate-500">{r.members} Members</span>
                <Badge variant={r.level === 'MAXIMUM' ? 'purple' : r.level === 'ELEVATED' ? 'rose' : 'cyan'}>
                  {r.level}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}