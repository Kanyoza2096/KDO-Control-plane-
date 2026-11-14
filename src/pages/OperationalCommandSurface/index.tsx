import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, Bot, Cable, CheckCircle2, ClipboardCheck, LockKeyhole, RefreshCw, ShieldAlert, Terminal } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { CONTROL_COMMANDS, type ControlCommandDefinition } from '../../lib/controlPlaneCommands';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

type Snapshot={health:any;commands:any[];workforce:any;connectors:any;readModel:any;reliability:any};
const EMPTY:Snapshot={health:null,commands:[],workforce:null,connectors:null,readModel:null,reliability:null};
function arr(v:any){return Array.isArray(v)?v:Array.isArray(v?.items)?v.items:Array.isArray(v?.commands)?v.commands:Array.isArray(v?.connectors)?v.connectors:Array.isArray(v?.data)?v.data:Array.isArray(v?.data?.commands)?v.data.commands:[]}
function val(v:any){return v===null||v===undefined||v===''?'UNKNOWN':String(v)}
function commandId(v:any){const id=v?.id??v?.commandId??v?.command_id??v?.name;return typeof id==='string'?id.trim():''}
function riskTone(risk:ControlCommandDefinition['risk']){return risk==='dangerous'?'border-rose-400/20 bg-rose-400/[.05] text-rose-200':risk==='caution'?'border-amber-400/20 bg-amber-400/[.05] text-amber-200':'border-emerald-400/20 bg-emerald-400/[.05] text-emerald-200'}
export function OperationalCommandSurfacePage(){
 const workspaceId=useStore(s=>s.workspaceId); const requestVersion=useRef(0);
 const [sourceAvailability,setSourceAvailability]=useState({health:false,commands:false,workforce:false,connectors:false,readModel:false,reliability:false});
 const [lastCompleteRead,setLastCompleteRead]=useState<string>(); const [lastPartialRead,setLastPartialRead]=useState<string>();
 const [data,setData]=useState(EMPTY); const [loading,setLoading]=useState(false); const [error,setError]=useState<string|null>(null); const [commandSearch,setCommandSearch]=useState('');
 const openCommandConsole=useOperatorWorkspaceStore(s=>s.openCommandConsole);
 const load=useCallback(async()=>{
  const requestedWorkspace=workspaceId; const version=++requestVersion.current;
  if(!requestedWorkspace){setLoading(false);setError('Select a workspace before loading operational commands.');return;}
  setLoading(true);setError(null);
  const r=await Promise.allSettled([api.getSystemHealth(),api.getControlCommands(),api.getWorkforceExecutionStatus(),api.getSystemConnectors(),api.getCommandCenterReadModel(),api.getGatewayObservability()]);
  if(version!==requestVersion.current||useStore.getState().workspaceId!==requestedWorkspace)return;
  const valid=(v:any)=>v!=null&&typeof v==='object'&&v.ok!==false&&typeof v.error!=='string';
  const listValid=(v:any)=>valid(v)&&(Array.isArray(v)||Array.isArray(v.commands)||Array.isArray(v.items)||Array.isArray(v.data));
  const flags={health:r[0].status==='fulfilled'&&valid(r[0].value),commands:r[1].status==='fulfilled'&&listValid(r[1].value),workforce:r[2].status==='fulfilled'&&valid(r[2].value),connectors:r[3].status==='fulfilled'&&valid(r[3].value),readModel:r[4].status==='fulfilled'&&valid(r[4].value),reliability:r[5].status==='fulfilled'&&valid(r[5].value)};
  const errors=Object.entries(flags).filter(([,ok])=>!ok).map(([name])=>name);
  setData((previous)=>({
   health:flags.health&&r[0].status==='fulfilled'?r[0].value:previous.health,
   commands:flags.commands&&r[1].status==='fulfilled'?arr(r[1].value):previous.commands,
   workforce:flags.workforce&&r[2].status==='fulfilled'?r[2].value:previous.workforce,
   connectors:flags.connectors&&r[3].status==='fulfilled'?r[3].value:previous.connectors,
   readModel:flags.readModel&&r[4].status==='fulfilled'?r[4].value:previous.readModel,
   reliability:flags.reliability&&r[5].status==='fulfilled'?r[5].value:previous.reliability,
  }));
  setSourceAvailability((previous)=>({health:previous.health||flags.health,commands:previous.commands||flags.commands,workforce:previous.workforce||flags.workforce,connectors:previous.connectors||flags.connectors,readModel:previous.readModel||flags.readModel,reliability:previous.reliability||flags.reliability}));
  const readAt=new Date().toISOString();
  if(errors.length===0){setLastCompleteRead(readAt);setLastPartialRead(undefined);setError(null);}
  else{setLastPartialRead(readAt);setError('Partial operational refresh. Unavailable sources: '+errors.join(', ')+'. Last-known workspace evidence is retained when available; unavailable truth remains UNKNOWN.');}
  setLoading(false);
 },[workspaceId]);
 useEffect(()=>{
  requestVersion.current+=1;
  setData(EMPTY);setSourceAvailability({health:false,commands:false,workforce:false,connectors:false,readModel:false,reliability:false});
  setError(null);setLastCompleteRead(undefined);setLastPartialRead(undefined);
  void load();
  return()=>{requestVersion.current+=1;};
 },[load]);
 const activeRuns=sourceAvailability.workforce?(Array.isArray(data.workforce?.runs)?data.workforce.runs.length:Number(data.workforce?.active_runs??data.workforce?.activeRuns??0)||0):null;
 const connectorCount=sourceAvailability.connectors?arr(data.connectors).length:null;
 const advertisedIds=new Set(data.commands.map(commandId).filter(Boolean));
 const registeredCommands=CONTROL_COMMANDS.filter(command=>advertisedIds.has(command.id));
 const filteredCommands=registeredCommands.filter(command=>`${command.label} ${command.id} ${command.description} ${command.scopes.join(' ')}`.toLowerCase().includes(commandSearch.trim().toLowerCase()));
 const commandCatalogReady=sourceAvailability.commands;
 return <PageContainer><div className="space-y-5">
  <header className="rounded-[2rem] border border-emerald-300/15 bg-emerald-300/[.02] p-5 sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.2em] text-emerald-300"><Activity className="h-4 w-4"/> P74 / OPERATIONAL COMMAND SURFACE</div><h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Operational command surface</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">A unified operator cockpit for posture, active runs, connectors and governed controls. Launches open the reviewed command console; KCPG remains authoritative for registration, authorization and execution.</p></div><button type="button" onClick={()=>void load()} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.05] px-4 text-xs text-slate-200"><RefreshCw className={loading?'h-3.5 w-3.5 animate-spin':'h-3.5 w-3.5'}/> Refresh</button></div></header>
  {error&&<div role="status" className="rounded-2xl border border-amber-300/20 bg-amber-300/[.04] p-4 text-xs text-amber-200"><AlertTriangle className="mr-2 inline h-4 w-4"/>{error}{lastCompleteRead&&<span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</span>}{lastPartialRead&&<span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialRead).toLocaleString()}</span>}</div>}
  <BentoGrid className="grid-cols-2 lg:grid-cols-4 md:auto-rows-[130px]" aria-label="Operational command overview"><BentoItem span="stat"><Metric icon={<ShieldAlert/>} label="SYSTEM POSTURE" value={sourceAvailability.health?val(data.health?.status??data.health?.state):"UNKNOWN"}/></BentoItem><BentoItem span="stat"><Metric icon={<Bot/>} label="ACTIVE RUNS" value={val(activeRuns)}/></BentoItem><BentoItem span="stat"><Metric icon={<Cable/>} label="CONNECTORS OBSERVED" value={val(connectorCount)}/></BentoItem><BentoItem span="stat"><Metric icon={<ClipboardCheck/>} label="GOVERNANCE READ MODEL" value={sourceAvailability.readModel?val(data.readModel?.state):"UNKNOWN"}/></BentoItem></BentoGrid>
  <section className="rounded-2xl border border-cyan-300/15 bg-cyan-300/[.025] p-4 sm:p-5">
   <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.16em] text-cyan-300"><Terminal className="h-4 w-4"/> Governed control launchpad</div><h2 className="mt-2 text-lg font-semibold text-white">Available operational commands</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">Only commands present in both the reviewed UI registry and the current live gateway registry can be launched here. Every action still passes through the command console’s session, role, scope, risk and backend contract checks.</p></div><div className="rounded-lg border border-white/10 px-3 py-2 font-mono text-[10px] text-slate-400">{commandCatalogReady?`${registeredCommands.length} / ${data.commands.length} launchable`:'REGISTRY UNKNOWN'}</div></div>
   {commandCatalogReady && registeredCommands.length>0 && <label className="mt-4 flex items-center gap-2 rounded-xl border border-white/[.08] bg-black/20 px-3 py-2.5"><Terminal className="h-4 w-4 text-slate-500"/><span className="sr-only">Search registered commands</span><input value={commandSearch} onChange={event=>setCommandSearch(event.target.value)} placeholder="Search commands, capabilities, or required scopes…" className="min-w-0 flex-1 bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-600 focus-visible:ring-1 focus-visible:ring-cyan-300"/><span className="whitespace-nowrap font-mono text-[9px] text-slate-600">{filteredCommands.length} MATCHES</span></label>}
   {!commandCatalogReady ? <div className="mt-4 rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-500">Live command registry is unavailable or empty. Dispatch controls remain hidden until authoritative command registration is observed.</div> : registeredCommands.length===0 ? <div className="mt-4 rounded-xl border border-dashed border-amber-300/20 bg-amber-300/[.025] p-4 text-xs text-amber-200">No live commands match the reviewed local registry. No dispatch controls are enabled; inspect the gateway registry and contract drift.</div> : filteredCommands.length===0 ? <div className="mt-4 rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-500">No registered command matches this search.</div> : <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{filteredCommands.map(command=><article key={command.id} className="flex min-w-0 flex-col rounded-xl border border-white/[.08] bg-black/20 p-3"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="text-sm font-semibold text-slate-100">{command.label}</h3><p className="mt-1 break-all font-mono text-[9px] text-slate-600">{command.id}</p></div><span className={`shrink-0 rounded-md border px-2 py-1 font-mono text-[8px] tracking-[.1em] ${riskTone(command.risk)}`}>{command.risk.toUpperCase()}</span></div><p className="mt-3 flex-1 text-xs leading-5 text-slate-400">{command.description}</p><div className="mt-3 flex flex-wrap gap-1">{command.scopes.map(scope=><span key={scope} className="rounded border border-white/[.07] px-1.5 py-1 font-mono text-[8px] text-slate-500">{scope}</span>)}</div><div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[.06] pt-3"><span className="inline-flex items-center gap-1.5 text-[9px] font-mono text-slate-500"><LockKeyhole className="h-3 w-3"/> {command.requiredRole.toUpperCase()} + LIVE GATEWAY</span><button type="button" onClick={()=>openCommandConsole(command.id)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cyan-300/20 bg-cyan-300/[.06] px-3 text-[10px] font-semibold text-cyan-200 transition hover:bg-cyan-300/[.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" aria-label={`Review ${command.label} in governed command console`}>Review <ArrowUpRight className="h-3.5 w-3.5"/></button></div></article>)}</div>}
  </section>
  <section className="grid gap-3 lg:grid-cols-2"><Panel title="Operator attention" icon={<AlertTriangle/>}><Row label="Health" value={val(data.health?.status??data.health?.state)}/><Row label="Commands observed" value={String(data.commands.length)}/><Row label="Workforce state" value={val(data.workforce?.state??data.workforce?.status)}/><Row label="Reliability feed" value={val(data.reliability?.state??data.reliability?.status)}/></Panel><Panel title="Control boundaries" icon={<ShieldAlert/>}><Row label="Browser authority" value="NONE"/><Row label="Authorization authority" value="BACKEND GOVERNANCE"/><Row label="Execution authority" value="ACTION KERNEL / PLATFORM"/><Row label="Completion proof" value="RECEIPT + VERIFICATION + RECONCILIATION"/></Panel></section>
  <section className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.16em] text-cyan-300"><CheckCircle2 className="h-4 w-4"/> Consequential command boundary</div><p className="mt-2 text-xs leading-6 text-slate-500">This launchpad never dispatches an ActionIntent directly. Review opens the existing governed command console, which revalidates the authoritative session and live gateway registration before dispatch. Consequential actions continue through governance, authorization, the Action Kernel, Connector Fabric, provider receipt, verification and reconciliation.</p></section>
 </div></PageContainer>
}
function Metric({icon,label,value}:{icon:ReactNode;label:string;value:string}){return <div className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4"><div className="flex items-center gap-2 text-[9px] font-mono tracking-[.16em] text-slate-600">{icon}{label}</div><div className="mt-2 text-lg font-semibold text-white break-words">{value}</div></div>}
function Panel({title,icon,children}:{title:string;icon:ReactNode;children:ReactNode}){return <section className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4 sm:p-5"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.16em] text-slate-500">{icon}{title}</div><div className="mt-4 space-y-2">{children}</div></section>}
function Row({label,value}:{label:string;value:string}){return <div className="flex items-start justify-between gap-4 rounded-xl border border-white/[.05] bg-black/15 px-3 py-2.5"><span className="text-xs text-slate-500">{label}</span><strong className="text-right text-xs font-mono text-slate-200 break-words">{value}</strong></div>}
