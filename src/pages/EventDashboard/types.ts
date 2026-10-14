export interface EventItem {
  id: string;
  title: string;
  type: 'COMMUNITY_CALL' | 'HACKATHON' | 'SECURITY_BRIEFING';
  date: string;
  attendees: number;
  location: string;
  isRegistered?: boolean;
  speaker?: string;
}
