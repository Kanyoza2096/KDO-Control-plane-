import { Badge } from '../../components/ui/Badge';
import { Activity } from 'lucide-react';

export function UniversalSwitchHeader() {
  return <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-3 sm:flex-row sm:items-center sm:justify-between">
    <div><div className="flex items-center gap-2.5"><h1 className="flex items-center gap-2 font-mono text-xl font-bold tracking-tight text-white md:text-2xl"><Activity className="h-6 w-6 text-cyan-300"/>UNIVERSAL SWITCH · GOVERNED OPERATIONS</h1><Badge variant="success">ACTIONS + LIVE ACTIVITY</Badge></div><p className="mt-1 text-xs text-slate-400 font-mono">Launch governed workspace operations and inspect backend-reported completed jobs, failures and reflex events. Physical actuator controls and electrical telemetry are not exposed by the activity feed.</p></div>
  </div>;
}
