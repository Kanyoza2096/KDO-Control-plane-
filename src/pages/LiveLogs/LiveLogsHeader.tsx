import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Terminal, Play, Pause, Trash2, Download } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface LiveLogsHeaderProps {
  isStreaming: boolean;
  onToggleStream: () => void;
  onClear: () => void;
}

export function LiveLogsHeader({ isStreaming, onToggleStream, onClear }: LiveLogsHeaderProps) {
  const { showToast } = useStore();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Terminal className="w-5 h-5 text-cyan-400" />
          LIVE KERNEL & CONTAINER LOG STREAM
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Streaming stdout/stderr syslog daemon, JSON structured logs, and eBPF kernel traces
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant={isStreaming ? 'emerald' : 'amber'} liveDot={isStreaming}>
          {isStreaming ? 'STREAMING ACTIVE' : 'PAUSED'}
        </Badge>
        <Button 
          size="sm" 
          variant={isStreaming ? 'primary' : 'secondary'} 
          onClick={onToggleStream} 
          icon={isStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        >
          {isStreaming ? 'Pause' : 'Resume'}
        </Button>
        <Button 
          size="sm" 
          variant="secondary" 
          onClick={() => showToast('Exporting log stream as JSON...')} 
          icon={<Download className="w-3.5 h-3.5" />}
        >
          Export
        </Button>
        <Button 
          size="sm" 
          variant="danger" 
          onClick={onClear} 
          icon={<Trash2 className="w-3.5 h-3.5" />}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}
