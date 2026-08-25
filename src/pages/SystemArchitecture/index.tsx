import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Network, Server, Cpu, Database, Shield, Globe, Layers } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function SystemArchitecturePage() {
  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['topology', 'live']}
        fetcher={() => api.getTopology()}
        listKeys={['nodes','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Network className="w-5 h-5 text-cyan-400" />
            SYSTEM ARCHITECTURE & CLUSTER MAP
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Distributed multi-zone topology, hardware accelerators, microservices mesh, and consensus rings
          </p>
        </div>

        <Badge variant="cyan" size="md">
          Mesh Architecture v3
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 font-mono text-xs">
        <Card variant="glass" className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 font-bold">
            <Globe className="w-4 h-4" />
            <span>LAYER 1: EDGE & INGRESS</span>
          </div>
          <p className="text-slate-400 font-sans text-xs">
            Global Anycast DNS and Envoy ingress proxies running eBPF XDP programs for sub-millisecond SYN flood defense and TLS 1.3 termination.
          </p>
          <div className="p-2 rounded-lg bg-white/5 border border-white/5 space-y-1 text-[11px] text-slate-400">
            <div>• 4x Edge Gateway Nodes</div>
            <div>• Cloudflare Magic Transit Peering</div>
            <div>• Zero-RTT Session Resumption</div>
          </div>
        </Card>

        <Card variant="glass" className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-purple-400 font-bold">
            <Cpu className="w-4 h-4" />
            <span>LAYER 2: COMPUTE & INFERENCE</span>
          </div>
          <p className="text-slate-400 font-sans text-xs">
            High-performance heterogenous compute cluster combining ARM64 Neoverse V2 worker nodes with 8x NVIDIA H100 GPU tensor accelerators.
          </p>
          <div className="p-2 rounded-lg bg-white/5 border border-white/5 space-y-1 text-[11px] text-slate-400">
            <div>• 48x Dedicated ARM64 Pods</div>
            <div>• 640 GB Aggregate GPU HBM3 VRAM</div>
            <div>• WASM Micro-V8 Rule Runtime</div>
          </div>
        </Card>

        <Card variant="glass" className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <Database className="w-4 h-4" />
            <span>LAYER 3: STORAGE & CONSENSUS</span>
          </div>
          <p className="text-slate-400 font-sans text-xs">
            Zero-knowledge cryptographic consensus ring running Raft-based state machines, NVMe vector indices, and S3 cold archives.
          </p>
          <div className="p-2 rounded-lg bg-white/5 border border-white/5 space-y-1 text-[11px] text-slate-400">
            <div>• 5-Node Raft Consensus Ring</div>
            <div>• 1.8M Chunk Vector Database</div>
            <div>• AES-256 GCM Hardware HSM Encryption</div>
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}