import { Radio } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { LiveWireEvent, type WireEvent } from './LiveWireEvent';

interface LiveWireProps {
  events: ReadonlyArray<WireEvent>;
  live: boolean;
  onOpenEvent?: (id: string) => void;
}

export function LiveWire({ events, live, onOpenEvent }: LiveWireProps) {
  return (
    <div className="cc-panel flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Radio
            className={live ? 'w-3.5 h-3.5 text-cyan-300' : 'w-3.5 h-3.5 text-slate-500'}
            aria-hidden="true"
          />
          <div>
            <div className="text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase">
              Live wire
            </div>
            <div className="mt-0.5 text-sm text-slate-200 font-medium">
              Recent activity
            </div>
          </div>
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          {live ? 'streaming' : 'paused'}
        </span>
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No activity yet"
          description="Events from workflows, deployments, and policy changes will appear here in real time."
          className="flex-1"
        />
      ) : (
        <ul className="-mx-1 overflow-y-auto max-h-[440px] divide-y divide-white/[0.04]">
          {events.map((event) => (
            <LiveWireEvent key={event.id} event={event} onOpen={onOpenEvent} />
          ))}
        </ul>
      )}
    </div>
  );
}
