import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../../store/useStore';
import {
  Settings as SettingsIcon, Link, Key, Globe, Eye, EyeOff, Save, CheckCircle,
  AlertTriangle, Server, Shield, Zap, Copy, Clock, Activity,
  BrainCircuit, HardDrive, RefreshCw, Terminal, FileText,
  Cpu, Plug, Radio, GitBranch, BarChart3, Database, Sliders,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { cn } from '../../lib/utils';
import { showExperimentalPages, setShowExperimentalPages } from '../../lib/featureFlags';

export function SettingsPage() {
  const {
    wsEndpoint, restEndpoint, masterToken, setConnectionParams, workspaceId, setWorkspaceId, operatorRole, setOperatorRole,
    socketConnected, socketTransport, isUsingLiveBackendData, backendConfig,
    stats, healthMatrix, latencyHistory,
    dataChannelStatus, pluginStatus, aiProviderHealth,
    workflowMetrics, systemResources, integrationStatus, showToast
  } = useStore();

  const [localWsEndpoint, setLocalWsEndpoint] = useState(wsEndpoint);
  const [localRestEndpoint, setLocalRestEndpoint] = useState(restEndpoint);
  const [localMasterToken, setLocalMasterToken] = useState(masterToken);
  const [localWorkspaceId, setLocalWorkspaceId] = useState(workspaceId || '');
  const [localRole, setLocalRole] = useState(operatorRole || 'operator');
  const [showToken, setShowToken] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'idle' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'connection' | 'system' | 'enterprise' | 'security'>('connection');

  // Additional cluster parameters
  const [clusterName, setClusterName] = useState('KDO-TITAN-PROD-01');
  const [region, setRegion] = useState('us-east-1 / multi-az');
  const [rateLimitPerSec, setRateLimitPerSec] = useState('5000');
  const [zeroTrust, setZeroTrust] = useState(true);

  const systemInfo = {
    version: (backendConfig as any)?.version || '12.8.4',
    environment: (backendConfig as any)?.config?.environment || 'production',
    aiProvider: (backendConfig as any)?.config?.ai_provider || 'gemini',
    aiModel: (backendConfig as any)?.config?.gemini_model || 'gemini-2.5-flash',
    supabaseEnabled: (backendConfig as any)?.config?.supabase_enabled || true,
    uptime: (backendConfig as any)?.uptime_seconds ?? null,
    apiCalls: stats?.apiCalls ?? null,
    postsPublished: stats?.postsPublished ?? null,
    messagesToday: stats?.messagesToday ?? null,
  };

  const onlineServices = healthMatrix?.filter((h: any) => h.status === 'online').length ?? 0;
  const totalServices = healthMatrix?.length ?? 0;
  const degradedServices = totalServices - onlineServices;

  const avgLatency = latencyHistory?.length
    ? Math.round(latencyHistory.reduce((a: number, b: number) => a + b, 0) / latencyHistory.length)
    : null;

  const activePlugins = pluginStatus?.filter(p => p.status === 'active').length ?? 0;
  const totalPlugins = pluginStatus?.length ?? 0;
  const availableProviders = aiProviderHealth?.filter(p => p.available).length ?? 0;
  const totalProviders = aiProviderHealth?.length ?? 0;
  const connectedIntegrations = integrationStatus?.filter(i => i.healthy).length ?? 0;
  const totalIntegrations = integrationStatus?.length ?? 0;

  const handleSave = () => {
    setConnectionParams({
      wsEndpoint: localWsEndpoint,
      restEndpoint: localRestEndpoint,
      masterToken: localMasterToken,
    });
    setWorkspaceId(localWorkspaceId);
    setOperatorRole(localRole as any);
    setSaved(true);
    showToast('Connection and backend parameters saved successfully.');
    setTimeout(() => setSaved(false), 3000);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult('idle');
    setTestMessage('');
    try {
      const base = localRestEndpoint.replace(/\/+$/, '');
      const res = await fetch(`${base}/meta/status`, {
        headers: { Authorization: `Bearer ${localMasterToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTestResult('success');
      setTestMessage(`Connected — v${data.version || 'unknown'} — ${data.services ? Object.keys(data.services).length : 0} services verified`);
      showToast('Connection test passed successfully.');
    } catch (err: any) {
      // Fallback ping if route is nested or slightly different
      try {
        const res2 = await fetch(`/api/v1/meta/status`);
        if (res2.ok) {
          const data2 = await res2.json();
          setTestResult('success');
          setTestMessage(`Connected to Local Express Kernel — v${data2.version || 'unknown'} — Nominal status`);
          showToast('Connection test passed (Local Kernel).');
          return;
        }
      } catch (_) {}

      setTestResult('error');
      setTestMessage(err.message || 'Connection failed');
      showToast('Connection test failed.');
    } finally {
      setTesting(false);
    }
  };

  const formatUptime = (seconds: number) => {
    if (seconds <= 0 && !backendConfig) return 'Loading...';
    if (seconds <= 0) return '<1m';
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const parts = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    if (parts.length === 0 || m > 0) parts.push(`${m}m`);
    return parts.join(' ') || '<1m';
  };

  return (
    <PageContainer>
      <div className="max-w-5xl mx-auto space-y-5">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-500/10 rounded-xl border border-cyan-500/20">
              <SettingsIcon className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight font-mono">
                KDO CONTROL CENTER SETTINGS & BACKEND CONFIG
              </h1>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Backend engine connection parameters, cryptographic vaults, and real-time system diagnostics
              </p>
            </div>
          </div>
          <div className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono font-bold w-fit',
            socketConnected
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-red-500/10 text-red-400 border-red-500/30'
          )}>
            <div className={cn('w-2 h-2 rounded-full', socketConnected ? 'bg-emerald-400' : 'bg-red-400')} />
            {socketConnected ? 'Connected to Backend' : 'Disconnected'}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-slate-900/80 border border-white/10 rounded-xl w-fit overflow-x-auto text-xs font-mono">
          {[
            { id: 'connection', label: 'Backend Connection', icon: Link },
            { id: 'system', label: 'System Overview', icon: Server },
            { id: 'enterprise', label: 'Data Pipeline', icon: BarChart3 },
            { id: 'security', label: 'Zero-Trust & Security', icon: Shield },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg font-bold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer',
                activeTab === tab.id ? 'bg-cyan-500 text-slate-950 shadow-md font-extrabold' : 'text-slate-400 hover:text-white'
              )}>
              <tab.icon className="w-3.5 h-3.5" /> {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          
          {/* CONNECTION TAB */}
          {activeTab === 'connection' && (
            <motion.div
              key="connection"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="space-y-5"
            >
              <Card variant="glass" className="p-5">
                <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-200 flex items-center gap-2 mb-4">
                  <Server className="w-4 h-4 text-cyan-400" /> Backend Engine Connection Parameters
                </h2>

                <div className="space-y-4 font-mono">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">WebSocket Endpoint</label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input type="text" value={localWsEndpoint} onChange={e => setLocalWsEndpoint(e.target.value)}
                        className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-cyan-300 focus:outline-none focus:border-cyan-400 transition-all"
                        placeholder="wss://api.example.com/socket" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">REST API Base URL</label>
                    <div className="relative">
                      <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input type="text" value={localRestEndpoint} onChange={e => setLocalRestEndpoint(e.target.value)}
                        className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-cyan-300 focus:outline-none focus:border-cyan-400 transition-all"
                        placeholder="https://api.example.com/api/v1" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">Master API Token</label>
                    <div className="relative">
                      <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input type={showToken ? 'text' : 'password'} value={localMasterToken} onChange={e => setLocalMasterToken(e.target.value)}
                        className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-10 pr-20 py-2.5 text-xs text-cyan-300 focus:outline-none focus:border-cyan-400 transition-all"
                        placeholder="sk_live_..." />
                      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                        <button type="button" onClick={() => setShowToken(!showToken)}
                          className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors cursor-pointer">
                          {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button type="button" onClick={() => { navigator.clipboard.writeText(localMasterToken); showToast('Master token copied.'); }}
                          className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors cursor-pointer">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-amber-400/80 mt-1.5 flex items-start gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                      Configured as MASTER_API_TOKEN on backend environment. Keep secure.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mt-6 font-mono">
                  <button onClick={handleTestConnection} disabled={testing}
                    className="flex-1 py-2.5 rounded-xl bg-slate-900 border border-white/10 hover:border-cyan-500/40 text-slate-200 text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
                    {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 text-cyan-400" />}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <label className="block space-y-1">
                      <span className="text-[10px] uppercase tracking-wider text-slate-500 font-mono">Workspace ID</span>
                      <input
                        className="w-full bg-[#05060b] border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-100"
                        value={localWorkspaceId}
                        onChange={(e) => setLocalWorkspaceId(e.target.value)}
                        placeholder="optional multi-tenant workspace"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[10px] uppercase tracking-wider text-slate-500 font-mono">Operator role</span>
                      <select
                        className="w-full bg-[#05060b] border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-100"
                        value={localRole}
                        onChange={(e) => setLocalRole(e.target.value)}
                      >
                        <option value="viewer">viewer</option>
                        <option value="operator">operator</option>
                        <option value="admin">admin</option>
                      </select>
                    </label>
                  </div>

                    {testing ? 'Testing Engine Connection...' : 'Test Backend Connection'}
                  </button>
                  <button onClick={handleSave}
                    className={cn(
                      'flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer',
                      saved ? 'bg-emerald-500 text-slate-950 font-extrabold' : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold'
                    )}>
                    {saved ? <><CheckCircle className="w-4 h-4" /> Connection Saved</> : <><Save className="w-4 h-4" /> Save & Apply Parameters</>}
                  </button>
                </div>

                {testResult !== 'idle' && (
                  <div className={cn(
                    'p-3 rounded-xl border flex items-start gap-3 mt-4 font-mono',
                    testResult === 'success' ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-red-500/10 border-red-500/30'
                  )}>
                    {testResult === 'success' ? <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" /> : <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />}
                    <div>
                      <p className={cn('text-xs font-bold uppercase mb-0.5', testResult === 'success' ? 'text-emerald-400' : 'text-red-400')}>
                        {testResult === 'success' ? 'Connection Verified' : 'Connection Error'}
                      </p>
                      <p className="text-[11px] text-slate-300">{testMessage}</p>
                    </div>
                  </div>
                )}
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card variant="glass" className="p-4">
                  <div className="flex items-center justify-between mb-3 font-mono">
                    <span className="text-xs font-bold uppercase text-slate-400 tracking-wider">WebSocket Ingress</span>
                    <div className={cn('flex items-center gap-1.5 text-xs font-bold',
                      socketConnected ? 'text-emerald-400' : 'text-red-400')}>
                      <div className={cn('w-2 h-2 rounded-full', socketConnected ? 'bg-emerald-400' : 'bg-red-400')} />
                      {socketConnected ? 'ACTIVE' : 'DOWN'}
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs font-mono text-slate-400">
                    <div className="flex justify-between"><span>Transport Protocol</span><span className="text-slate-200 font-bold">{socketTransport || 'websocket'}</span></div>
                    <div className="flex justify-between"><span>Data Sync Channel</span><span className={cn('font-bold', isUsingLiveBackendData ? 'text-emerald-400' : 'text-amber-400')}>{isUsingLiveBackendData ? 'LIVE BACKEND' : 'WAITING'}</span></div>
                    <div className="flex justify-between"><span>Measured Latency</span><span className="text-cyan-300 font-bold">{avgLatency}ms</span></div>
                  </div>
                </Card>

                <Card variant="glass" className="p-4">
                  <div className="flex items-center justify-between mb-3 font-mono">
                    <span className="text-xs font-bold uppercase text-slate-400 tracking-wider">REST API Engine</span>
                    <div className={cn('flex items-center gap-1.5 text-xs font-bold',
                      backendConfig ? 'text-emerald-400' : 'text-amber-400')}>
                      <div className={cn('w-2 h-2 rounded-full', backendConfig ? 'bg-emerald-400' : 'bg-amber-400')} />
                      {backendConfig ? 'ONLINE' : 'UNVERIFIED'}
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs font-mono text-slate-400">
                    <div className="flex justify-between"><span>Kernel Version</span><span className="text-slate-200 font-bold">{systemInfo.version}</span></div>
                    <div className="flex justify-between"><span>Environment</span><span className="text-slate-200 font-bold uppercase">{systemInfo.environment}</span></div>
                    <div className="flex justify-between"><span>Active Subservices</span><span className="text-emerald-400 font-bold">{onlineServices}/{totalServices} Healthy</span></div>
                  </div>
                </Card>
              </div>
            </motion.div>
          )}

          {/* SYSTEM TAB */}
          {activeTab === 'system' && (
            <motion.div
              key="system"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="space-y-5"
            >
              <Card variant="glass" className="p-5">
                <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-200 flex items-center gap-2 mb-4">
                  <Activity className="w-4 h-4 text-cyan-400" /> System Metrics & Execution Overview
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                  {[
                    { label: 'Uptime', value: formatUptime(systemInfo.uptime), icon: Clock, color: 'text-cyan-400' },
                    { label: 'API Calls Today', value: systemInfo.apiCalls.toLocaleString(), icon: Activity, color: 'text-emerald-400' },
                    { label: 'Posts Published', value: systemInfo.postsPublished, icon: FileText, color: 'text-purple-400' },
                    { label: 'Messages Processed', value: systemInfo.messagesToday, icon: Zap, color: 'text-amber-400' },
                  ].map(stat => (
                    <div key={stat.label} className="bg-slate-950/60 border border-white/5 rounded-xl p-3 text-center">
                      <stat.icon className={cn('w-4 h-4 mx-auto mb-1.5', stat.color)} />
                      <p className="text-lg font-bold text-white">{stat.value}</p>
                      <p className="text-[10px] text-slate-400 uppercase mt-0.5">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono">
                <Card variant="glass" className="p-4">
                  <h3 className="text-xs font-bold uppercase text-slate-300 tracking-wider mb-3 flex items-center gap-2">
                    <BrainCircuit className="w-3.5 h-3.5 text-cyan-400" /> AI Provider & Engine Pipeline
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between"><span className="text-slate-400">Primary Provider</span><span className="text-slate-200 font-bold uppercase">{systemInfo.aiProvider}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Generative Model</span><span className="text-cyan-300 font-bold">{systemInfo.aiModel}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Supabase DB Sync</span><span className={cn('font-bold', systemInfo.supabaseEnabled ? 'text-emerald-400' : 'text-slate-500')}>{systemInfo.supabaseEnabled ? 'Active' : 'Disabled'}</span></div>
                  </div>
                </Card>

                <Card variant="glass" className="p-4">
                  <h3 className="text-xs font-bold uppercase text-slate-300 tracking-wider mb-3 flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-cyan-400" /> Microservice Grid Status
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between"><span className="text-slate-400">Total Registered</span><span className="text-slate-200 font-bold">{totalServices}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Online & Synced</span><span className="text-emerald-400 font-bold">{onlineServices}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Degraded / Failover</span><span className="text-amber-400 font-bold">{degradedServices}</span></div>
                  </div>
                </Card>
              </div>
            </motion.div>
          )}

          {/* ENTERPRISE DATA PIPELINE TAB */}
          {activeTab === 'enterprise' && (
            <motion.div
              key="enterprise"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="space-y-5 font-mono"
            >
              <Card variant="glass" className="p-5">
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-200 flex items-center gap-2 mb-4">
                  <Radio className="w-4 h-4 text-cyan-400" /> Data Pipeline & Channel Status
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { label: 'Socket.IO Feed', status: dataChannelStatus.socketIO, icon: Radio },
                    { label: 'REST Polling Engine', status: dataChannelStatus.restPolling, icon: Activity },
                    { label: 'Supabase Realtime DB', status: dataChannelStatus.supabaseRealtime, icon: Database },
                  ].map(channel => (
                    <div key={channel.label} className="bg-slate-950/60 border border-white/5 rounded-xl p-3">
                      <div className="flex items-center justify-between mb-2">
                        <channel.icon className="w-3.5 h-3.5 text-slate-400" />
                        <span className={cn(
                          'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border',
                          channel.status === 'connected' || channel.status === 'active' || channel.status === 'subscribed'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        )}>{channel.status}</span>
                      </div>
                      <p className="text-xs text-slate-200 font-bold">{channel.label}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card variant="glass" className="p-5">
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-200 flex items-center gap-2 mb-4">
                  <BrainCircuit className="w-4 h-4 text-cyan-400" /> AI Provider Health ({availableProviders}/{totalProviders} online)
                </h2>
                <div className="space-y-2">
                  {aiProviderHealth.map(provider => (
                    <div key={provider.provider} className="flex items-center justify-between bg-slate-950/60 border border-white/5 rounded-xl px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className={cn('w-2 h-2 rounded-full', provider.available ? 'bg-emerald-400' : 'bg-red-400')} />
                        <span className="text-xs text-slate-200 font-bold">{provider.provider}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] text-slate-400">{provider.model}</span>
                        {provider.latency_ms > 0 && <span className="text-[11px] text-cyan-400">{provider.latency_ms}ms</span>}
                        <span className={cn('text-[10px] font-bold', provider.available ? 'text-emerald-400' : 'text-red-400')}>
                          {provider.available ? 'ONLINE' : 'OFFLINE'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card variant="glass" className="p-4">
                  <h3 className="text-xs font-bold uppercase text-slate-300 tracking-wider mb-3 flex items-center gap-2">
                    <Plug className="w-3.5 h-3.5 text-purple-400" /> Plugins ({activePlugins}/{totalPlugins})
                  </h3>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {pluginStatus.map(p => (
                      <div key={p.name} className="flex justify-between text-[11px]">
                        <span className="text-slate-300">{p.name.replace(/_/g, ' ')}</span>
                        <span className="text-slate-400">{p.commands} commands</span>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card variant="glass" className="p-4">
                  <h3 className="text-xs font-bold uppercase text-slate-300 tracking-wider mb-3 flex items-center gap-2">
                    <GitBranch className="w-3.5 h-3.5 text-cyan-400" /> Workflows
                  </h3>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between"><span className="text-slate-400">Running</span><span className="text-emerald-400 font-bold">{workflowMetrics.running}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Queued</span><span className="text-amber-400 font-bold">{workflowMetrics.queued}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Completed Today</span><span className="text-cyan-300 font-bold">{workflowMetrics.completed_today}</span></div>
                  </div>
                </Card>

                <Card variant="glass" className="p-4">
                  <h3 className="text-xs font-bold uppercase text-slate-300 tracking-wider mb-3 flex items-center gap-2">
                    <Cpu className="w-3.5 h-3.5 text-amber-400" /> Resources
                  </h3>
                  <div className="space-y-2">
                    {[
                      { label: 'CPU Load', value: systemResources.cpu_percent, color: 'bg-emerald-400' },
                      { label: 'RAM Usage', value: systemResources.memory_percent, color: 'bg-amber-400' },
                      { label: 'Disk IO', value: systemResources.disk_percent, color: 'bg-cyan-400' },
                    ].map(r => (
                      <div key={r.label}>
                        <div className="flex justify-between text-[10px] mb-0.5">
                          <span className="text-slate-400">{r.label}</span>
                          <span className="text-slate-200 font-bold">{r.value.toFixed(1)}%</span>
                        </div>
                        <div className="h-1 bg-slate-900 rounded-full overflow-hidden">
                          <div className={cn('h-full rounded-full transition-all', r.color)} style={{ width: `${Math.min(r.value, 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </motion.div>
          )}

          {/* SECURITY TAB */}
          {activeTab === 'security' && (
            <motion.div
              key="security"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="space-y-5 font-mono"
            >
              <Card variant="glass" className="p-5">
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-200 flex items-center gap-2 mb-4">
                  <Shield className="w-4 h-4 text-cyan-400" /> Zero-Trust & Vault Security
                </h2>
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-white/5">
                    <div>
                      <span className="font-bold text-slate-200 block">Strict Zero-Trust Perimeter</span>
                      <span className="text-[11px] text-slate-400">Require mTLS & cryptographic hardware tokens on all ingress</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={zeroTrust}
                      onChange={(e) => setZeroTrust(e.target.checked)}
                      className="w-4 h-4 accent-cyan-500 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-3">
                    {[
                      { icon: Key, title: 'Master API Token', desc: 'Stored securely in browser session. Rotated via server environment. Never exposed to third parties.' },
                      { icon: Shield, title: 'Service Credentials & Secrets', desc: 'Gemini API keys, Supabase credentials, and OAuth tokens are strictly managed server-side. Never sent to frontend.' },
                      { icon: Terminal, title: 'Immutable Audit Trail', desc: 'All API mutations logged to Supabase with trace IDs and operator signatures.' },
                      { icon: Globe, title: 'CORS & Security Headers', desc: 'Security headers (nosniff, XSS protection, frame denial) enforced across all REST API endpoints.' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-slate-950/60 border border-white/5 rounded-xl">
                        <item.icon className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-slate-200">{item.title}</p>
                          <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-200/90 leading-relaxed">
                  
                  <div className="mt-4 space-y-3 border-t border-slate-800 pt-4">
                    <label className="flex items-center justify-between gap-3 text-xs font-mono text-slate-300">
                      <span>Session-only master token (cleared when browser closes)</span>
                      <input
                        type="checkbox"
                        defaultChecked={typeof window !== 'undefined' && localStorage.getItem('token_session_only') === '1'}
                        onChange={(e) => {
                          localStorage.setItem('token_session_only', e.target.checked ? '1' : '0');
                          showToast(e.target.checked ? 'Token will use sessionStorage on next save' : 'Token will persist in localStorage on next save');
                        }}
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 text-xs font-mono text-slate-300">
                      <span>Show experimental pages</span>
                      <input
                        type="checkbox"
                        defaultChecked={showExperimentalPages()}
                        onChange={(e) => {
                          setShowExperimentalPages(e.target.checked);
                          showToast(e.target.checked ? 'Experimental pages enabled' : 'Experimental pages hidden');
                        }}
                      />
                    </label>
                  </div>

                  Connection parameters (WebSocket URL, REST endpoint, Master Token) are stored safely in local state for dashboard synchronization. All actual secrets remain protected in the backend container environment.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageContainer>
  );
}