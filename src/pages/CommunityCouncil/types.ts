export interface Proposal {
  id: string;
  title: string;
  author: string;
  votesYes: number;
  votesNo: number;
  quorum: number;
  status: 'ACTIVE_VOTING' | 'PASSED' | 'QUEUED';
  description?: string;
}

export interface ValidatorNode {
  name: string;
  stake: string;
  uptime: string;
  reputation: number;
}
