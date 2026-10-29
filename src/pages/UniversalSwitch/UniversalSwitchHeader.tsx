import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Power, AlertOctagon } from 'lucide-react';

export function UniversalSwitchHeader() {
  const emergencyGridScram = useStore((state) => state.emergencyGridScram);
  return <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80"><div><div className="flex items-center gap-2.5"><h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2"><Power className="w-6 h-6 text-cyan-300"/>ACTUATOR &amp; SWITCH CONTROL</h1><Badge variant="secondary">BACKEND-BOUND</Badge></div><p className="text-xs text-slate-400 font-mono mt-1">Backend-reported actuator state and governed operations. No electrical-grid simulation or invented measurements.</p></div><Button variant="danger" size="sm" onClick={() => void emergencyGridScram()} leftIcon={<AlertOctagon className="w-3.5 h-3.5"/>} className="text-xs font-mono">Request emergency stop</Button></div>;
}
