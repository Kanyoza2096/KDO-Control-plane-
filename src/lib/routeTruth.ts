import { PAGE_BY_ID, resolvePageId, type PageDef } from '../pages/registry';
import { getPageContractAlignment, PAGE_CONTRACT_ALIGNMENT, type PageContractStatus } from './pageContractAlignment';

export type RouteTruthState =
  | 'AUTHORITATIVE'
  | 'BACKEND_BOUND'
  | 'LEGACY_MUTATION'
  | 'LOCAL_TOOL'
  | 'UNBOUND'
  | 'UNKNOWN';

export interface RouteTruth {
  pageId: string;
  label: string;
  level: PageDef['level'];
  tier: PageDef['tier'];
  legacy: boolean;
  state: RouteTruthState;
  contractStatus: PageContractStatus;
  dataSources: readonly string[];
  actions: readonly string[];
  notes: string;
  disclosure: string;
}

const STATE_BY_CONTRACT: Record<PageContractStatus, RouteTruthState> = {
  authoritative: 'AUTHORITATIVE',
  'backend-bound': 'BACKEND_BOUND',
  'legacy-mutation': 'LEGACY_MUTATION',
  'local-tool': 'LOCAL_TOOL',
  unbound: 'UNBOUND',
};

const DISCLOSURE: Record<RouteTruthState, string> = {
  AUTHORITATIVE: 'Reads the command-center authoritative aggregate. Runtime health is not asserted by this label.',
  BACKEND_BOUND: 'Reads through the gateway client. Contract metadata does not prove the route is live in this environment.',
  LEGACY_MUTATION: 'At least one mutation still uses a named API method. Governed admission is not proven for those actions.',
  LOCAL_TOOL: 'Runs locally in the browser. No server data or remote mutation is claimed.',
  UNBOUND: 'No aligned backend contract is recorded. Treat live capability as unavailable until it is verified.',
  UNKNOWN: 'This route is not registered. No capability or data posture can be claimed.',
};

export function getRouteTruth(requestedPageId: string): RouteTruth {
  const pageId = resolvePageId(requestedPageId);
  const page = PAGE_BY_ID[pageId];
  if (!page) {
    return {
      pageId,
      label: 'Unknown route',
      level: 'operations',
      tier: 'experimental',
      legacy: false,
      state: 'UNKNOWN',
      contractStatus: 'unbound',
      dataSources: [],
      actions: [],
      notes: 'No registered page definition.',
      disclosure: DISCLOSURE.UNKNOWN,
    };
  }

  const hasDetailedAlignment = Object.prototype.hasOwnProperty.call(PAGE_CONTRACT_ALIGNMENT, pageId);
  const contract = getPageContractAlignment(pageId);
  const contractStatus = hasDetailedAlignment ? contract.status : page.contractStatus;
  const state = STATE_BY_CONTRACT[contractStatus] ?? 'UNKNOWN';
  return {
    pageId,
    label: page.label,
    level: page.level,
    tier: page.tier,
    legacy: Boolean(page.legacy),
    state,
    contractStatus,
    dataSources: hasDetailedAlignment ? contract.apiMethods : [],
    actions: hasDetailedAlignment ? contract.mutationMethods : [],
    notes: hasDetailedAlignment ? contract.notes : 'Registry contract status only; no detailed API alignment record is published for this route.',
    disclosure: DISCLOSURE[state],
  };
}
