import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RefreshCw,
  Maximize2,
  Minimize2,
  Filter,
  Zap,
  Activity,
  ShieldCheck,
  Radio,
  Cpu,
  Database,
  Layers,
  Globe,
  Sliders,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';

export interface TopologyNode {
  id: string;
  name: string;
  category: 'INGRESS' | 'AUTH' | 'COMPUTE' | 'AI' | 'STORAGE' | 'ANALYTICS';
  tech: string;
  latency: string;
  throughput: string;
  status: 'optimal' | 'warning' | 'busy';
  xRatio: number; // 0..1 relative to canvas width
  yRatio: number; // 0..1 relative to canvas height
  color: string;
  glowColor: string;
  iconName: string;
}

export interface TopologyConnection {
  id: string;
  from: string;
  to: string;
  protocol: 'eBPF' | 'gRPC' | 'WASM' | 'mTLS';
  load: number; // 0..1
  color: string;
  curved?: boolean;
}

export interface ActivePacket {
  id: string;
  connectionId: string;
  fromId: string;
  toId: string;
  progress: number; // 0..1
  speed: number;
  size: number;
  protocol: 'eBPF' | 'gRPC' | 'WASM' | 'mTLS';
  color: string;
}

export interface NodeRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

const DEFAULT_NODES: TopologyNode[] = []; // pure projector — no seed topology

const DEFAULT_CONNECTIONS: TopologyConnection[] = [];

interface TopologyCanvasProps {
  height?: number;
  onNodeSelect?: (node: TopologyNode | null) => void;
  className?: string;
}

export function TopologyCanvasGraph({ height = 480, onNodeSelect, className = '' }: TopologyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [trafficDensity, setTrafficDensity] = useState<'low' | 'medium' | 'high' | 'stress'>('medium');
  const [protocolFilter, setProtocolFilter] = useState<'ALL' | 'eBPF' | 'gRPC' | 'WASM' | 'mTLS'>('ALL');
  const [layoutMode, setLayoutMode] = useState<'MESH' | 'PIPELINE' | 'CIRCULAR'>('MESH');
  const [selectedNode, setSelectedNode] = useState<TopologyNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<TopologyNode | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Dynamic layout calculation for node coordinates based on layoutMode
  const getLayoutNodes = useCallback((mode: 'MESH' | 'PIPELINE' | 'CIRCULAR'): TopologyNode[] => {
    return DEFAULT_NODES.map((node, index) => {
      let xRatio = node.xRatio;
      let yRatio = node.yRatio;

      if (mode === 'PIPELINE') {
        const pipelineRatios = [
          { xRatio: 0.1, yRatio: 0.5 },
          { xRatio: 0.28, yRatio: 0.5 },
          { xRatio: 0.46, yRatio: 0.5 },
          { xRatio: 0.64, yRatio: 0.5 },
          { xRatio: 0.80, yRatio: 0.5 },
          { xRatio: 0.92, yRatio: 0.5 },
        ];
        if (pipelineRatios[index]) {
          xRatio = pipelineRatios[index].xRatio;
          yRatio = pipelineRatios[index].yRatio;
        }
      } else if (mode === 'CIRCULAR') {
        const total = DEFAULT_NODES.length;
        const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
        const rx = 0.36;
        const ry = 0.35;
        xRatio = 0.5 + Math.cos(angle) * rx;
        yRatio = 0.5 + Math.sin(angle) * ry;
      }

      return { ...node, xRatio, yRatio };
    });
  }, []);

  const [nodes, setNodes] = useState<TopologyNode[]>(() => getLayoutNodes('MESH'));
  const [packetsRef] = useState<ActivePacket[]>([]);
  const [ripplesRef] = useState<NodeRipple[]>([]);
  const mousePosRef = useRef<{ x: number; y: number }>({ x: -1000, y: -1000 });

  // Update layout when layoutMode changes
  useEffect(() => {
    setNodes(getLayoutNodes(layoutMode));
  }, [layoutMode, getLayoutNodes]);

  // Handle packet spawn logic based on trafficDensity & protocolFilter
  const spawnPacket = useCallback(
    (conns: TopologyConnection[], nodeList: TopologyNode[]) => {
      const activeConns = conns.filter(
        (c) => protocolFilter === 'ALL' || c.protocol === protocolFilter
      );
      if (activeConns.length === 0) return;

      const randomConn = activeConns[Math.floor(Math.random() * activeConns.length)];
      const speedMult =
        trafficDensity === 'low'
          ? 0.003
          : trafficDensity === 'medium'
          ? 0.006
          : trafficDensity === 'high'
          ? 0.010
          : 0.016;

      const pkt: ActivePacket = {
        id: `pkt-${Math.random().toString(36).substr(2, 7)}`,
        connectionId: randomConn.id,
        fromId: randomConn.from,
        toId: randomConn.to,
        progress: 0,
        speed: speedMult + Math.random() * 0.004,
        size: Math.random() * 2.5 + 2.5,
        protocol: randomConn.protocol,
        color: randomConn.color,
      };

      packetsRef.push(pkt);
    },
    [trafficDensity, protocolFilter, packetsRef]
  );

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let lastSpawnTime = performance.now();

    const spawnInterval =
      trafficDensity === 'low'
        ? 600
        : trafficDensity === 'medium'
        ? 300
        : trafficDensity === 'high'
        ? 150
        : 60;

    let sweepAngle = 0;

    const render = (now: number) => {
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      // 1. Draw Subtle Grid Background
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // 2. Radar Sweep Beam
      sweepAngle += 0.008;
      const centerX = width / 2;
      const centerY = height / 2;
      const maxRadius = Math.max(width, height) * 0.6;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, maxRadius, sweepAngle, sweepAngle + 0.35);
      ctx.closePath();
      const sweepGradient = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        maxRadius
      );
      sweepGradient.addColorStop(0, 'rgba(6, 182, 212, 0.08)');
      sweepGradient.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = sweepGradient;
      ctx.fill();
      ctx.restore();

      // Convert relative node positions to pixel positions
      const nodeMap = new Map<string, { x: number; y: number; node: TopologyNode }>();
      nodes.forEach((n) => {
        const px = n.xRatio * width;
        const py = n.yRatio * height;
        nodeMap.set(n.id, { x: px, y: py, node: n });
      });

      // 3. Draw Connection Lines (Bezier Paths)
      DEFAULT_CONNECTIONS.forEach((conn) => {
        if (protocolFilter !== 'ALL' && conn.protocol !== protocolFilter) return;

        const from = nodeMap.get(conn.from);
        const to = nodeMap.get(conn.to);
        if (!from || !to) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);

        // Control point for smooth curve
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2 - 25;
        ctx.quadraticCurveTo(midX, midY, to.x, to.y);

        // Gradient Stroke for Connection
        const grad = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
        grad.addColorStop(0, conn.color + 'aa');
        grad.addColorStop(1, conn.color + '33');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -now * 0.02;
        ctx.stroke();

        ctx.restore();
      });

      // 4. Update & Spawn Active Packets
      if (isPlaying && now - lastSpawnTime > spawnInterval) {
        spawnPacket(DEFAULT_CONNECTIONS, nodes);
        lastSpawnTime = now;
      }

      // Draw active packet particles
      for (let i = packetsRef.length - 1; i >= 0; i--) {
        const pkt = packetsRef[i];
        if (isPlaying) {
          pkt.progress += pkt.speed;
        }

        const from = nodeMap.get(pkt.fromId);
        const to = nodeMap.get(pkt.toId);

        if (!from || !to || pkt.progress >= 1) {
          if (to && pkt.progress >= 1) {
            // Trigger ripple effect on destination node
            ripplesRef.push({
              x: to.x,
              y: to.y,
              radius: 12,
              maxRadius: 36,
              alpha: 0.8,
              color: pkt.color,
            });
          }
          packetsRef.splice(i, 1);
          continue;
        }

        // Calculate position on quadratic curve
        const t = pkt.progress;
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2 - 25;

        const px = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * midX + t * t * to.x;
        const py = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * midY + t * t * to.y;

        // Draw Packet Glowing Orb
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, pkt.size, 0, Math.PI * 2);
        ctx.fillStyle = pkt.color;
        ctx.shadowColor = pkt.color;
        ctx.shadowBlur = 12;
        ctx.fill();

        // Packet Trail
        const tPrev = Math.max(0, t - 0.04);
        const pxPrev = (1 - tPrev) * (1 - tPrev) * from.x + 2 * (1 - tPrev) * tPrev * midX + tPrev * tPrev * to.x;
        const pyPrev = (1 - tPrev) * (1 - tPrev) * from.y + 2 * (1 - tPrev) * tPrev * midY + tPrev * tPrev * to.y;

        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(pxPrev, pyPrev);
        ctx.strokeStyle = pkt.color + '88';
        ctx.lineWidth = pkt.size * 0.8;
        ctx.stroke();

        ctx.restore();
      }

      // 5. Draw Destination Ripples
      for (let i = ripplesRef.length - 1; i >= 0; i--) {
        const rip = ripplesRef[i];
        rip.radius += 0.8;
        rip.alpha -= 0.025;

        if (rip.alpha <= 0 || rip.radius >= rip.maxRadius) {
          ripplesRef.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rip.color;
        ctx.globalAlpha = rip.alpha;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // 6. Draw Nodes
      let currentlyHovered: TopologyNode | null = null;
      const mPos = mousePosRef.current;

      nodeMap.forEach(({ x, y, node }) => {
        const isSelected = selectedNode?.id === node.id;
        const distToMouse = Math.hypot(mPos.x - x, mPos.y - y);
        const isHovered = distToMouse < 26;

        if (isHovered) {
          currentlyHovered = node;
        }

        ctx.save();

        // Node Outer Pulsing Aura
        const pulseRadius = 24 + Math.sin(now * 0.005) * 3;
        ctx.beginPath();
        ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
        ctx.fillStyle = node.glowColor;
        ctx.globalAlpha = isHovered || isSelected ? 0.35 : 0.15;
        ctx.fill();
        ctx.globalAlpha = 1.0;

        // Outer Spinning Dashed Ring
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.strokeStyle = node.color;
        ctx.lineWidth = isSelected ? 2.5 : 1.5;
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = now * 0.01;
        ctx.stroke();
        ctx.setLineDash([]);

        // Node Core Circle
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fillStyle = '#090d16';
        ctx.strokeStyle = node.color;
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.shadowColor = node.color;
        ctx.shadowBlur = isSelected ? 18 : 8;
        ctx.fill();
        ctx.stroke();

        // Status Indicator LED Dot
        ctx.beginPath();
        ctx.arc(x + 10, y - 10, 4, 0, Math.PI * 2);
        ctx.fillStyle = node.status === 'optimal' ? '#10b981' : node.status === 'busy' ? '#f59e0b' : '#ef4444';
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 6;
        ctx.fill();

        // Node Label
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 4;
        ctx.fillText(node.name, x, y + 36);

        // Node Subtitle/Tech
        ctx.font = '9px monospace';
        ctx.fillStyle = node.color;
        ctx.fillText(`${node.tech} (${node.throughput})`, x, y + 48);

        ctx.restore();
      });

      setHoveredNode(currentlyHovered);

      if (isPlaying) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [nodes, isPlaying, trafficDensity, protocolFilter, selectedNode, spawnPacket, packetsRef, ripplesRef]);

  // Canvas Resize Observer
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      canvas.width = rect.width * dpr;
      canvas.height = height * dpr;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [height]);

  // Canvas Click Handler
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    let clickedNode: TopologyNode | null = null;
    nodes.forEach((n) => {
      const px = n.xRatio * rect.width;
      const py = n.yRatio * height;
      const dist = Math.hypot(clickX - px, clickY - py);
      if (dist < 26) {
        clickedNode = n;
      }
    });

    setSelectedNode(clickedNode);
    if (onNodeSelect) {
      onNodeSelect(clickedNode);
    }
  };

  // Canvas Mouse Move Handler
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    mousePosRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full bg-slate-950/90 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl font-mono select-none ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : ''
      } ${className}`}
    >
      {/* Top Controls Overlay Bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 border border-white/10 backdrop-blur-md text-xs">
        {/* Left: Playback & Density */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={isPlaying ? 'secondary' : 'cyber'}
            onClick={() => setIsPlaying(!isPlaying)}
            leftIcon={isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
          >
            {isPlaying ? 'Pause' : 'Resume'}
          </Button>

          {/* Density Selector */}
          <div className="hidden sm:flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px]">
            <span className="text-slate-500 px-1">Traffic:</span>
            {(['low', 'medium', 'high', 'stress'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setTrafficDensity(d)}
                className={`px-2 py-0.5 rounded uppercase font-bold transition-colors cursor-pointer ${
                  trafficDensity === d ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Center: Layout Toggle */}
        <div className="hidden md:flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px]">
          <span className="text-slate-500 px-1">Layout:</span>
          {(['MESH', 'PIPELINE', 'CIRCULAR'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setLayoutMode(m)}
              className={`px-2 py-0.5 rounded uppercase font-bold transition-colors cursor-pointer ${
                layoutMode === m ? 'bg-purple-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Right: Protocol Filter & Fullscreen */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px]">
            <Filter className="w-3 h-3 text-cyan-400 ml-1" />
            {(['ALL', 'eBPF', 'mTLS', 'WASM', 'gRPC'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setProtocolFilter(p)}
                className={`px-1.5 py-0.5 rounded font-bold transition-colors cursor-pointer ${
                  protocolFilter === p ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        style={{ height: isFullscreen ? '100vh' : `${height}px` }}
        className="w-full block cursor-crosshair pt-12"
      />

      {/* Floating Hover HUD Tooltip */}
      {hoveredNode && (
        <div className="absolute bottom-4 left-4 z-20 p-3 rounded-xl bg-slate-900/95 border border-cyan-500/50 backdrop-blur-md shadow-2xl text-xs space-y-1 animate-fadeIn">
          <div className="flex items-center gap-2 font-bold text-white">
            <span className="w-2 h-2 rounded-full bg-emerald-400 status-live" />
            {hoveredNode.name}
          </div>
          <div className="text-[11px] text-cyan-400">Tech: {hoveredNode.tech}</div>
          <div className="text-[11px] text-slate-300">
            Latency: <strong className="text-emerald-400">{hoveredNode.latency}</strong> | Rate: <strong className="text-purple-400">{hoveredNode.throughput}</strong>
          </div>
        </div>
      )}

      {/* Bottom Selected Node Inspector Bar */}
      {selectedNode && (
        <div className="absolute bottom-3 left-3 right-3 z-20 p-3 rounded-xl bg-cyan-950/90 border border-cyan-400/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 font-bold">
              {selectedNode.category[0]}
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">{selectedNode.name}</h4>
              <p className="text-slate-300 text-[11px]">{selectedNode.tech} • Latency: <strong className="text-emerald-400">{selectedNode.latency}</strong></p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="cyan" size="sm">{selectedNode.throughput}</Badge>
            <Badge variant="success" size="sm">0.00% DROP</Badge>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-slate-400 hover:text-white px-2 py-1"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
