import { Badge } from '../../components/ui/Badge';
import { RefreshCw } from 'lucide-react';

interface AutonomousHeaderProps {
  eventsProcessed: string;
  confidenceScore: number;
}

export function AutonomousHeader({ eventsProcessed, confidenceScore }: AutonomousHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin" />
          AUTONOMOUS OODA DECISION LOOP
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Continuous Observe-Orient-Decide-Act state machine, neural confidence telemetry, and circuit breakers
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Badge variant="cyan" size="md">
          {eventsProcessed} EVENTS PROCESSED
        </Badge>
        <Badge variant="success" size="md">
          CONFIDENCE: {confidenceScore}%
        </Badge>
      </div>
    </div>
  );
}
