import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { TopologyCanvasGraph } from '../../components/ui/TopologyCanvasGraph';
import { useStore } from '../../store/useStore';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
import {
  GitBranch,
  Activity,
  ArrowRight,
  Zap,
  RefreshCw,
  Layers,
  ShieldCheck,
  Cpu,
  Database,
  Radio,
  Play,
  Pause,
  Eye,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface EventPacket {
  id: string;
  traceId: string;
  source: string;
  destination: string;
  sizeBytes: number;
  latencyMs: number;
  protocol: 'gRPC' | 'eBPF' | 'WASM' | 'mTLS';
  status: 'DELIVERED' | 'IN_FLIGHT' | 'THROTTLED';
  ts: string;
}

export function DataFlowVisualizerPage() {
  const { showToast } = useStore();
  const [selectedStage, setSelectedStage] = useState<number | null>(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedPacket, setSelectedPacket] = useState<EventPacket | null>(null);
  const [packets, setPackets] = useState<EventPacket[]>([]);
  const [packetsCount] = useState<number | null>(null);

  // Production projector rule: packets only come from backend event data.
  // No random packet generation, synthetic counters, or fake stage telemetry.

  const STAGES = [
    { name: '1. Ingress & Edge Proxy', tech: 'eBPF XDP / Envoy', latency: '—', status: 'unknown', rate: '—', icon: Radio, desc: 'Kernel-level packet filtering with eBPF hooks.' },
    { name: '2. Zero-Trust Authenticator', tech: 'Ed25519 / KMS', latency: '—', status: 'unknown', rate: '—', icon: ShieldCheck, desc: 'SPIFFE/SPIRE identity token signature verification.' },
    { name: '3. Rule Engine & DAG', tech: 'WASM Micro-V8', latency: '—', status: 'unknown', rate: '—', icon: Cpu, desc: 'Isolated sandbox executing routing DAG logic.' },
    { name: '4. Neural Inference Engine', tech: 'TensorRT-LLM', latency: '—', status: 'unknown', rate: '—', icon: Zap, desc: 'Low-latency GPU tensor inference dispatch.' },
    { name: '5. Raft Consensus Ledger', tech: 'etcd / ZK Ring', latency: '—', status: 'unknown', rate: '—', icon: Database, desc: 'High-availability state replication across edge nodes.' },
  ];

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['body', 'live']}
        fetcher={() => api.getOrganismBody()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <GitBranch className="w-5 h-5 text-cyan-400" />
            DATA FLOW & TOPOLOGY PIPELINE
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Backend-observed packet journey, stage latency, backpressure telemetry, and hop statistics — unavailable fields remain unknown
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled
            title="Live packet animation is driven by backend events"
            leftIcon={<Radio className="w-3.5 h-3.5 text-slate-500" />}
          >
            Backend-driven flow
          </Button>
          <Badge variant="cyan" size="md">
            End-to-End Latency: —
          </Badge>
        </div>
      </div>

      <EnterpriseFilterBar searchPlaceholder="Filter transit nodes, packet trace IDs, gRPC endpoints, or WASM sandboxes..." />

      {/* Top Telemetry Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <StatCard
          label="Total Packets Processed"
          value={packetsCount == null ? '—' : packetsCount.toLocaleString()}
          delta="Unavailable"
          deltaType="positive"
          icon={<GitBranch className="w-5 h-5 text-cyan-400" />}
          subtext="Backend telemetry required"
          live
          
        />
        <StatCard
          label="Avg Pipeline Latency"
          value="—"
          delta="Backend telemetry required"
          deltaType="positive"
          icon={<Zap className="w-5 h-5 text-emerald-400" />}
          subtext="Target: <50ms"
          glow="emerald"
          
        />
        <StatCard
          label="Backpressure Buffer"
          value="—"
          delta="Backend telemetry required"
          deltaType="positive"
          icon={<Layers className="w-5 h-5 text-purple-400" />}
          subtext="Buffer telemetry required"
          
        />
        <StatCard
          label="Active Micro-v8 Sandboxes"
          value="—"
          delta="Backend telemetry required"
          deltaType="positive"
          icon={<Cpu className="w-5 h-5 text-indigo-400" />}
          subtext="Sandbox telemetry required"
          glow="cyan"
          
        />
      </div>

      {/* Interactive Topology Visualizer Canvas */}
      <Card variant="glass" className="p-4 font-mono text-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <span className="text-slate-300 font-bold uppercase flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-400" />
            REAL-TIME CANVAS SERVICE TOPOLOGY GRAPH
          </span>
          <span className="text-emerald-400 text-[11px] flex items-center gap-1.5 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 status-live" />
            BACKEND TELEMETRY REQUIRED
          </span>
        </div>

        {/* Real-time HTML5 Canvas Topology Render */}
        <TopologyCanvasGraph
          height={480}
          onNodeSelect={(node) => {
            if (node) {
              showToast(`Selected topology node: ${node.name} (${node.tech})`);
            }
          }}
        />
      </Card>

      {/* Real-time Event Stream Table */}
      <Card variant="glass" className="p-5 font-mono text-xs space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Live Transit Packet Event Log Stream
            </h3>
          </div>
          <Badge variant="cyan" size="sm" liveDot>
            AWAITING BACKEND EVENTS
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase">
                <th className="py-2.5 px-2">Trace ID</th>
                <th className="py-2.5 px-2">Protocol</th>
                <th className="py-2.5 px-2">Source → Destination</th>
                <th className="py-2.5 px-2">Payload Size</th>
                <th className="py-2.5 px-2">Hop Latency</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {packets.map((pkt) => (
                <tr key={pkt.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-2 text-cyan-400 font-bold">{pkt.traceId}</td>
                  <td className="py-2.5 px-2">
                    <Badge variant={pkt.protocol === 'eBPF' ? 'cyan' : pkt.protocol === 'mTLS' ? 'emerald' : pkt.protocol === 'WASM' ? 'purple' : 'secondary'} size="sm">
                      {pkt.protocol}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-2 text-slate-300 font-medium">
                    {pkt.source} <span className="text-slate-500">→</span> {pkt.destination}
                  </td>
                  <td className="py-2.5 px-2 text-slate-400">{pkt.sizeBytes} B</td>
                  <td className="py-2.5 px-2 text-emerald-400 font-bold">{pkt.latencyMs}ms</td>
                  <td className="py-2.5 px-2">
                    <Badge variant={pkt.status === 'DELIVERED' ? 'success' : 'warning'} size="sm">
                      {pkt.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-2 text-right">
                    <button
                      onClick={() => {
                        setSelectedPacket(pkt);
                        showToast(`Inspecting packet trace ${pkt.traceId}`);
                      }}
                      className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Packet Inspection Drawer Modal */}
      {selectedPacket && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <Card variant="glass" className="max-w-lg w-full p-6 font-mono text-xs space-y-4 border border-cyan-500/40">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="font-bold text-cyan-400 uppercase text-sm">
                Packet Payload Trace: {selectedPacket.traceId}
              </span>
              <button
                onClick={() => setSelectedPacket(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-slate-300 bg-slate-950 p-3 rounded-lg border border-slate-800">
              <div><strong className="text-slate-500">Packet ID:</strong> {selectedPacket.id}</div>
              <div><strong className="text-slate-500">Source:</strong> {selectedPacket.source}</div>
              <div><strong className="text-slate-500">Destination:</strong> {selectedPacket.destination}</div>
              <div><strong className="text-slate-500">Payload Size:</strong> {selectedPacket.sizeBytes} Bytes</div>
              <div><strong className="text-slate-500">Hop Latency:</strong> {selectedPacket.latencyMs} ms</div>
              <div><strong className="text-slate-500">Protocol:</strong> {selectedPacket.protocol}</div>
            </div>

            <Button variant="cyber" className="w-full" onClick={() => setSelectedPacket(null)}>
              Close Inspector
            </Button>
          </Card>
        </div>
      )}
    </PageContainer>
  );
}
