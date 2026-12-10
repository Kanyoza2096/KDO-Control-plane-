import { stamp } from './useDirectorCore';

export function orderTimelineEvents<T>(events: T[], limit = 20): Array<{ event: T; at: number | null; index: number }> {
  return events
    .map((event, index) => ({ event, at: stamp(event), index }))
    .sort((a, b) => {
      if (a.at === null && b.at === null) return a.index - b.index;
      if (a.at === null) return 1;
      if (b.at === null) return -1;
      return b.at - a.at || a.index - b.index;
    })
    .slice(0, limit);
}
