import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Calendar, Plus, ExternalLink } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface EventHeaderProps {
  onHostEvent: () => void;
}

export function EventHeader({ onHostEvent }: EventHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Calendar className="w-5 h-5 text-cyan-400" />
          COMMUNITY EVENTS & DEVELOPER SUMMITS
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Keynotes, hackathons, community townhalls, and security briefings
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="cyan" size="md">
          Global Mesh Calendar
        </Badge>
        <Button variant="primary" size="sm" onClick={onHostEvent} icon={<Plus className="w-3.5 h-3.5" />}>
          Host Community Event
        </Button>
      </div>
    </div>
  );
}
