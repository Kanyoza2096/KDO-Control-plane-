export interface EmailLog {
  id: string;
  recipient: string;
  subject: string;
  template: string;
  status: 'delivered' | 'queued' | 'bounced';
  timestamp: string;
  latencyMs: number;
}

export interface EmailTemplate {
  id: string;
  name: string;
  category: string;
  lastUsed: string;
}
