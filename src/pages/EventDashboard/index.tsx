import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { EventHeader } from './EventHeader';
import { EventStats } from './EventStats';
import { EventGrid } from './EventGrid';
import { FeaturedSummit } from './FeaturedSummit';
import { EventItem } from './types';

export function EventDashboardPage() {
  const { showToast } = useStore();
  const [events, setEvents] = useState<EventItem[]>([]);

  const handleRSVP = (id: string) => {
    setEvents(events.map(e => {
      if (e.id === id) {
        const next = !e.isRegistered;
        showToast(next ? `RSVP confirmed for ${e.title}` : `RSVP cancelled for ${e.title}`);
        return { ...e, isRegistered: next, attendees: next ? e.attendees + 1 : e.attendees - 1 };
      }
      return e;
    }));
  };

  const handleHostEvent = () => {
    showToast('Event host proposal form opened');
  };

  return (
    <PageContainer>
      <EventHeader onHostEvent={handleHostEvent} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <EventStats />
      </div>

      <div className="space-y-4">
        <FeaturedSummit />
        <EventGrid events={events} onRSVP={handleRSVP} />
      </div>
    </PageContainer>
  );
}
