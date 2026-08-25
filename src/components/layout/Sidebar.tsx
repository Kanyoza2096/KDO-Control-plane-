import { useState } from 'react';
import { useStore } from '../../store/useStore';
import { useQuery } from '@tanstack/react-query';
import { 
  LayoutDashboard, 
  Vote, 
  ShieldAlert, 
  Radio, 
  Zap, 
  Terminal, 
  Sparkles, 
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  Layers,
  FileCode,
  Mail,
  Share2,
  Activity,
  Settings as SettingsIcon,
  Cpu,
  Binary,
  GitMerge,
  Flame,
  BookOpen,
  Blocks,
  Briefcase,
  MessageSquare,
  LineChart,
  CalendarClock,
  CheckSquare,
  KeyRound,
  ShieldCheck,
  Users,
  FileCheck,
  ShoppingBag,
  Building2,
  Bot,
  Tag,
  UserCheck,
  ToggleRight,
  Bell,
  GitBranch,
  Network,
  Server,
  PlayCircle,
  Calendar,
  Github,
  Heart,
  RefreshCw,
  TrendingUp,
  Award,
  Search,
  Beaker,
  Brain
} from 'lucide-react';
import { cn } from '../../lib/utils'
import { formatUptime } from '../../utils/formatters';
import { showExperimentalPages } from '../../lib/featureFlags';

interface NeuralSyncIndicatorProps {
  color?: 'cyan' | 'emerald' | 'purple' | 'rose' | 'amber';
}

function NeuralSyncIndicator({ color = 'cyan' }: NeuralSyncIndicatorProps) {
  const colorMap = {
    cyan: {
      dot: 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.85)]',
      ring: 'border-cyan-400/40',
      aura: 'bg-cyan-400/20'
    },
    emerald: {
      dot: 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]',
      ring: 'border-emerald-400/40',
      aura: 'bg-emerald-400/20'
    },
    purple: {
      dot: 'bg-purple-400 shadow-[0_0_6px_rgba(192,132,252,0.85)]',
      ring: 'border-purple-400/40',
      aura: 'bg-purple-400/20'
    },
    rose: {
      dot: 'bg-rose-400 shadow-[0_0_6px_rgba(244,63,94,0.85)]',
      ring: 'border-rose-400/40',
      aura: 'bg-rose-400/20'
    },
    amber: {
      dot: 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.85)]',
      ring: 'border-amber-400/40',
      aura: 'bg-amber-400/20'
    }
  };

  const c = colorMap[color] || colorMap.cyan;

  return (
    <div className="relative flex items-center justify-center w-3 h-3 shrink-0 select-none">
      <div className={cn("absolute inset-0 rounded-full animate-ping opacity-25", c.aura)} style={{ animationDuration: '1.8s' }} />
      <div className={cn("absolute w-3 h-3 rounded-full border border-dashed animate-spin-slow", c.ring)} style={{ animationDuration: '5s' }} />
      <div className={cn("w-1 h-1 rounded-full animate-pulse", c.dot)} />
    </div>
  );
}

const getBadgeColorKey = (badge: string): 'cyan' | 'emerald' | 'purple' | 'rose' | 'amber' => {
  if (badge === 'LIVE') return 'emerald';
  if (badge === 'VOTE') return 'purple';
  if (!isNaN(Number(badge))) return 'rose';
  return 'cyan';
};

export function Sidebar() {
  const { currentPage, setCurrentPage } = useStore();
  const [expandedCategory, setExpandedCategory] = useState<string | null>('core');

  // ═══════════════════════════════════════════════════════════════
  // REAL BACKEND DATA CONNECTIONS
  // ═══════════════════════════════════════════════════════════════

  // Fetch real incidents from Python FastAPI backend
  const { data: incidentsData, isLoading: incidentsLoading } = useQuery({
    queryKey: ['sidebar', 'incidents'],
    queryFn: async () => {
      const res = await fetch('/api/v1/guardian/issues');
      if (!res.ok) throw new Error('Failed to fetch incidents');
      const data = await res.json();
      return data;
    },
    refetchInterval: 5000, // Poll every 5 seconds
    retry: 3,
    staleTime: 3000,
  });

  // Fetch real council status
  const { data: councilData, isLoading: councilLoading } = useQuery({
    queryKey: ['sidebar', 'council'],
    queryFn: async () => {
      const res = await fetch('/api/v1/council/statistics');
      if (!res.ok) throw new Error('Failed to fetch council status');
      const data = await res.json();
      return data;
    },
    refetchInterval: 10000, // Poll every 10 seconds
    retry: 3,
    staleTime: 5000,
  });

  // Fetch real cluster health
  const { data: healthData, isLoading: healthLoading } = useQuery({
    queryKey: ['sidebar', 'health'],
    queryFn: async () => {
      const token = useStore.getState().masterToken;
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/v1/health/deep', { headers });
      if (!res.ok) throw new Error('Failed to fetch health');
      return res.json();
    },
    refetchInterval: 30000, // Poll every 30 seconds
    retry: 3,
    staleTime: 15000,
  });

  // Extract real values from backend data
  const blockedActions = incidentsData?.blockedActions || [];
  const unresolvedIncidents = blockedActions.filter((i: any) => i.status !== 'resolved').length;
  
  const activeProposals = councilData?.activeProposals || 0;
  const isCouncilDeliberating = activeProposals > 0;

  const servicesHealthy = healthData?.services_healthy || 0;
  const servicesTotal = healthData?.services_total || 0;
  const clusterOnline = servicesTotal > 0 && servicesHealthy === servicesTotal;
  const clusterDegraded = servicesTotal > 0 && servicesHealthy < servicesTotal && servicesHealthy > 0;
  const clusterOffline = servicesTotal > 0 && servicesHealthy === 0;

  const SECTIONS = [
    {
      id: 'core',
      title: 'Core Systems',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'council', label: 'Council Center', icon: <Vote className="w-4 h-4" />, badge: isCouncilDeliberating ? 'VOTE' : null, badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
        { id: 'guardian', label: 'Guardian Sentry', icon: <ShieldAlert className="w-4 h-4" />, badge: null, badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
        { id: 'incident', label: 'Incident Triage', icon: <AlertTriangle className="w-4 h-4" />, badge: unresolvedIncidents > 0 ? `${unresolvedIncidents}` : null, badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30' },
      ]
    },
    {
      id: 'autonomous_circulation',
      title: 'Autonomous Ecosystem',
      items: [
        { id: 'circulation', label: 'Circulation Monitor', icon: <Activity className="w-4 h-4" /> },
        { id: 'pulse', label: 'Universal Pulse', icon: <Radio className="w-4 h-4" /> },
        { id: 'heartbeat', label: 'Heartbeat Monitor', icon: <Heart className="w-4 h-4" /> },
        { id: 'reflexes', label: 'Reflex Interceptor', icon: <Zap className="w-4 h-4" /> },
        { id: 'dreams', label: 'Cognitive Dreams', icon: <Brain className="w-4 h-4" /> },
        { id: 'condition', label: 'Condition Engine', icon: <LineChart className="w-4 h-4" /> },
        { id: 'content', label: 'Content Engine', icon: <Sparkles className="w-4 h-4" /> },
        { id: 'autonomous', label: 'OODA Decision Loop', icon: <RefreshCw className="w-4 h-4" /> },
        { id: 'predictions', label: 'Predictive Matrix', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'quality', label: 'Content Quality', icon: <Award className="w-4 h-4" /> },
        { id: 'competitors', label: 'Competitor Intel', icon: <Search className="w-4 h-4" /> },
      ]
    },
    {
      id: 'ai_engine',
      title: 'AI & Inference',
      items: [
        { id: 'brain', label: 'AI Brain', icon: <Sparkles className="w-4 h-4" /> },
        { id: 'aiengine', label: 'AI Engine', icon: <Cpu className="w-4 h-4" /> },
        { id: 'aichat', label: 'AI Copilot Chat', icon: <Bot className="w-4 h-4" /> },
        { id: 'knowledge', label: 'Knowledge Base', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'aiprofiles', label: 'Agent Personas', icon: <UserCheck className="w-4 h-4" /> },
      ]
    },
    {
      id: 'orchestration',
      title: 'Pipelines & Logic',
      items: [
        { id: 'workflows', label: 'Workflows & DAGs', icon: <GitMerge className="w-4 h-4" /> },
        { id: 'rules', label: 'Rule Builder', icon: <FileCode className="w-4 h-4" /> },
        { id: 'metaengine', label: 'MetaEngine', icon: <Terminal className="w-4 h-4" /> },
        { id: 'scheduler', label: 'Cron Scheduler', icon: <CalendarClock className="w-4 h-4" /> },
        { id: 'tasks', label: 'Task Queue', icon: <CheckSquare className="w-4 h-4" /> },
        { id: 'workflowruns', label: 'Workflow Runs', icon: <PlayCircle className="w-4 h-4" /> },
      ]
    },
    {
      id: 'infra_telemetry',
      title: 'Infra & Observability',
      items: [
        { id: 'switch', label: 'Universal Switch', icon: <Zap className="w-4 h-4" /> },
        { id: 'director', label: 'Director / Orbit', icon: <Radio className="w-4 h-4" /> },
        { id: 'monitoring', label: 'Cluster Monitoring', icon: <Activity className="w-4 h-4" /> },
        { id: 'prometheus', label: 'Prometheus TSDB', icon: <Flame className="w-4 h-4" /> },
        { id: 'apianalytics', label: 'API Gateway Ingress', icon: <Activity className="w-4 h-4" /> },
        { id: 'dataflow', label: 'Data Flow Topology', icon: <GitBranch className="w-4 h-4" /> },
        { id: 'architecture', label: 'System Architecture', icon: <Network className="w-4 h-4" /> },
        { id: 'logs', label: 'Live Logs', icon: <Terminal className="w-4 h-4" /> },
      ]
    },
    {
      id: 'services_security',
      title: 'Services & Governance',
      items: [
        { id: 'security', label: 'Zero-Trust IAM', icon: <ShieldCheck className="w-4 h-4" /> },
        { id: 'apimanager', label: 'API Keys Vault', icon: <KeyRound className="w-4 h-4" /> },
        { id: 'audit', label: 'Audit Logs', icon: <FileCheck className="w-4 h-4" /> },
        { id: 'tenants', label: 'Tenant Orgs', icon: <Building2 className="w-4 h-4" /> },
        { id: 'users', label: 'Operators Directory', icon: <Users className="w-4 h-4" /> },
        { id: 'marketplace', label: 'Marketplace', icon: <ShoppingBag className="w-4 h-4" /> },
        { id: 'integrations', label: 'Integrations', icon: <Blocks className="w-4 h-4" /> },
        { id: 'email', label: 'Transactional Mailer', icon: <Mail className="w-4 h-4" /> },
        { id: 'pdf', label: 'PDF Merger Engine', icon: <Layers className="w-4 h-4" /> },
        { id: 'payload', label: 'Payload Inspector', icon: <Binary className="w-4 h-4" /> },
        { id: 'posts', label: 'Omni Posts', icon: <Share2 className="w-4 h-4" /> },
        { id: 'messenger', label: 'Command Intercom', icon: <MessageSquare className="w-4 h-4" /> },
        { id: 'community', label: 'Community Council', icon: <Users className="w-4 h-4" /> },
        { id: 'events', label: 'Events & Summits', icon: <Calendar className="w-4 h-4" /> },
        { id: 'github', label: 'GitHub Connector', icon: <Github className="w-4 h-4" /> },
        { id: 'features', label: 'Feature Flags', icon: <ToggleRight className="w-4 h-4" /> },
        { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
      ]
    }
  ];

  
  const showExp = showExperimentalPages();
  const experimentalIds = new Set([
    'switch', 'email', 'pdf', 'payload', 'marketplace', 'mis',
    'events', 'community', 'dataflow', 'architecture', 'servicedetail',
    'emailservice', 'pdfmerger', 'payloadinspector',
  ]);
  const visibleSections = visibleSections.map((section) => ({
    ...section,
    items: section.items.filter((item: any) => showExp || !experimentalIds.has(item.id)),
  })).filter((section) => section.items.length > 0);

return (
    <aside className="w-full md:w-64 shrink-0 bg-[#0d111b]/80 backdrop-blur-md md:min-h-[calc(100vh-61px)] p-3 border-r border-white/5 flex flex-col justify-between overflow-y-auto max-h-screen">
      <div className="space-y-3 w-full">
        {visibleSections.map((sec) => (
          <div key={sec.id} className="space-y-1">
            <button
              onClick={() => setExpandedCategory(expandedCategory === sec.id ? null : sec.id)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 hover:text-cyan-400 transition-colors"
            >
              <span>{sec.title}</span>
              {expandedCategory === sec.id ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>

            {expandedCategory === sec.id && (
              <div className="space-y-0.5 pl-1">
                {sec.items.map((item) => {
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setCurrentPage(item.id)}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-mono transition-all duration-150 cursor-pointer text-left whitespace-nowrap group',
                        isActive
                          ? 'bg-white/10 text-cyan-400 font-bold border border-white/10 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className={cn(isActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300')}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </div>

                      {item.badge && (
                        <span className={cn('inline-flex items-center gap-1.5 text-[9px] font-mono font-bold px-2 py-0.5 rounded border shadow-inner', item.badgeColor)}>
                          <NeuralSyncIndicator color={getBadgeColorKey(item.badge)} />
                          <span>{item.badge}</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Subsystem health status card at bottom */}
      <div className="hidden md:block mt-4 p-3 rounded-xl bg-[#1a1f2e] border border-white/5 text-xs font-mono">
        <div className="flex items-center justify-between text-slate-400 mb-1.5">
          <span>CLUSTER MESH</span>
          <span className={cn(
            'flex items-center gap-1.5 text-[11px]',
            clusterOnline ? 'text-emerald-400' : clusterDegraded ? 'text-amber-400' : 'text-rose-400'
          )}>
            <NeuralSyncIndicator color={clusterOnline ? 'emerald' : clusterDegraded ? 'amber' : 'rose'} />
            <span className="font-bold">
              {healthLoading ? 'SCANNING...' : clusterOnline ? 'ONLINE' : clusterDegraded ? 'DEGRADED' : 'OFFLINE'}
            </span>
          </span>
        </div>
        <div className="text-[10px] text-slate-400 space-y-0.5">
          <div className="flex justify-between">
            <span>SERVICES:</span>
            <span className="text-slate-200">
              {healthLoading ? '--/--' : `${servicesHealthy}/${servicesTotal}`}
            </span>
          </div>
          <div className="flex justify-between">
            <span>UPTIME:</span>
            <span className="text-cyan-300 font-semibold">
              {healthLoading
                ? '...'
                : formatUptime(
                    (healthData as any)?.uptime_seconds ??
                      useStore.getState().backendConfig?.uptime_seconds
                  )}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}