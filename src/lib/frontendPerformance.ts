export interface PerformanceBudget {
  firstContentfulPaintMs: number;
  largestContentfulPaintMs: number;
  interactionToNextPaintMs: number;
  longTaskMs: number;
  jsAssetBytes: number;
  cssAssetBytes: number;
}

export const DEFAULT_PERFORMANCE_BUDGET: PerformanceBudget = {
  firstContentfulPaintMs: 1_800,
  largestContentfulPaintMs: 2_500,
  interactionToNextPaintMs: 200,
  longTaskMs: 200,
  jsAssetBytes: 700_000,
  cssAssetBytes: 250_000,
};

export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const clamped = Math.min(1, Math.max(0, p));
  const index = (sorted.length - 1) * clamped;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

export function classifyBudget(value: number, budget: number): 'pass' | 'warning' | 'fail' {
  if (!Number.isFinite(value) || !Number.isFinite(budget) || budget <= 0) return 'fail';
  if (value <= budget) return 'pass';
  if (value <= budget * 1.2) return 'warning';
  return 'fail';
}

export function shouldCollectPerformance(): boolean {
  if (typeof window === 'undefined') return false;
  if (document.visibilityState === 'hidden') return false;
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean };
  }).connection;
  return connection?.saveData !== true;
}
