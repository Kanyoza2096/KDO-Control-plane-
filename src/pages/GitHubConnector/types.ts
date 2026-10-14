export interface Repo {
  name: string;
  branch: string;
  lastCommit: string;
  commitsAhead: number;
  ciStatus: 'passed' | 'running' | 'failed';
  stars: number;
  forks: number;
  openPRs: number;
}

export interface CIJob {
  name: string;
  repo: string;
  duration: string;
  status: 'passed' | 'running' | 'failed';
}
