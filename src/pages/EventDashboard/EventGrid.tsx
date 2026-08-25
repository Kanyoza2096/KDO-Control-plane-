import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EventItem } from './types';
import { Calendar, Users, MapPin, ExternalLink, Check } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface EventGridProps {
  events: EventItem[];
  onRSVP: (id: string) => void;
}

export function EventGrid({ events, onRSVP }: EventGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
      {events.map((ev) => (
        <Card key={ev.id} variant="glass" className="p-4 space-y-3 flex flex-col justify-between hover:border-white/10 transition-colors">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5 font-semibold">
                {ev.type}
              </span>
              <span className="text-slate-400 text-[11px] flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {ev.attendees} Attending
              </span>
            </div>

            <h2 className="font-bold text-sm text-slate-100">{ev.title}</h2>

            <div className="space-y-1 text-slate-400 pt-1">
              <div className="flex items-center gap-2 text-cyan-300">
                <Calendar className="w-3.5 h-3.5" />
                <span>{ev.date}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <MapPin className="w-3.5 h-3.5" />
                <span>{ev.location}</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-white/5">
            <Button
              size="sm"
              variant={ev.isRegistered ? 'secondary' : 'primary'}
              className="w-full"
              onClick={() => onRSVP(ev.id)}
              icon={ev.isRegistered ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <ExternalLink className="w-3.5 h-3.5" />}
            >
              {ev.isRegistered ? 'Registered (Pass Ready)' : 'RSVP / Join Event'}
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
