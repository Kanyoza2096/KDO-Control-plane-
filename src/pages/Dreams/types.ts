export interface GeneratedInsight {
  id: string;
  category: 'Latency' | 'Memory' | 'Consensus' | 'Engagement';
  title: string;
  description: string;
  confidenceScore: number;
  discoveredAt: string;
  applied: boolean;
}

export interface LearningHistoryPoint {
  cycle: string;
  accuracy: number;
  loss: number;
  memoryConsolidatedMb: number;
}

export interface PatternDiscovery {
  id: string;
  patternName: string;
  occurrences: number;
  impact: string;
  vectorSimilarity: number;
  tags: string[];
}
