import { create } from 'zustand';

export type EvidenceKind =
  | 'event'
  | 'telemetry'
  | 'command'
  | 'decision'
  | 'evidence'
  | 'trace'
  | 'actor';

export type EvidenceState = 'verified' | 'observed' | 'pending' | 'unknown' | 'failed';

export interface EvidenceTimelineItem {
  id: string;
  occurredAt: string;
  kind: EvidenceKind;
  state: EvidenceState;
  title: string;
  summary: string;
  source?: string;
  actor?: string;
  correlationId?: string;
  transactionId?: string;
  target?: string;
}

interface EvidenceTimelineState {
  items: EvidenceTimelineItem[];
  selectedId: string | null;
  activeKinds: EvidenceKind[];
  query: string;
  setItems: (items: EvidenceTimelineItem[]) => void;
  select: (id: string | null) => void;
  toggleKind: (kind: EvidenceKind) => void;
  setQuery: (query: string) => void;
  resetFilters: () => void;
}

const allKinds: EvidenceKind[] = [
  'event',
  'telemetry',
  'command',
  'decision',
  'evidence',
  'trace',
  'actor',
];

export const useEvidenceTimelineStore = create<EvidenceTimelineState>((set) => ({
  items: [],
  selectedId: null,
  activeKinds: allKinds,
  query: '',
  setItems: (items) => set({ items }),
  select: (selectedId) => set({ selectedId }),
  toggleKind: (kind) => set((state) => {
    const active = state.activeKinds.includes(kind)
      ? state.activeKinds.filter((item) => item !== kind)
      : [...state.activeKinds, kind];
    return { activeKinds: active };
  }),
  setQuery: (query) => set({ query }),
  resetFilters: () => set({ activeKinds: allKinds, query: '' }),
}));

export const selectFilteredEvidence = (
  state: EvidenceTimelineState,
): EvidenceTimelineItem[] => {
  const query = state.query.trim().toLowerCase();

  return state.items
    .filter((item) => state.activeKinds.includes(item.kind))
    .filter((item) => {
      if (!query) return true;
      return [
        item.title,
        item.summary,
        item.source,
        item.actor,
        item.correlationId,
        item.transactionId,
        item.target,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    })
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
};
