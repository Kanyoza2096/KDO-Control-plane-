export interface Proposal {
  id: string;
  title: string;
  author: string;
  votesYes: number;
  votesNo: number;
  quorum: number;
  status: 'ACTIVE_VOTING' | 'PASSED' | 'QUEUED' | 'UNKNOWN';
  description?: string;
}

export interface ValidatorNode {
  name: string;
  stake: string;
  uptime: string;
  reputation: number;
}
