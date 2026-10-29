export type FrontendMetricKind =
  | 'navigation'
  | 'render'
  | 'command'
  | 'realtime'
  | 'error'
  | 'resource'
  | 'performance';

export interface FrontendMetric {
  id: string;
  kind: FrontendMetricKind;
  name: string;
  value: number;
  unit: 'ms' | 'count' | 'bytes' | 'ratio';
  at: string;
  route?: string;
  correlationId?: string;
  detail?: string;
}

const MAX_METRICS = 500;
const metrics: FrontendMetric[] = [];
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function boundedPush(metric: FrontendMetric) {
  metrics.push(metric);
  if (metrics.length > MAX_METRICS) metrics.splice(0, metrics.length - MAX_METRICS);
  notify();
}

export function recordFrontendMetric(
  input: Omit<FrontendMetric, 'id' | 'at'>,
): FrontendMetric {
  const metric: FrontendMetric = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    at: new Date().toISOString(),
  };
  boundedPush(metric);
  return metric;
}

export function getFrontendMetrics(): readonly FrontendMetric[] {
  return metrics;
}

export function subscribeFrontendMetrics(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function clearFrontendMetrics() {
  metrics.length = 0;
  notify();
}

export function measureFrontend<T>(
  kind: FrontendMetricKind,
  name: string,
  operation: () => T,
  detail?: string,
): T {
  const start = performance.now();
  try {
    return operation();
  } finally {
    recordFrontendMetric({
      kind,
      name,
      value: Math.max(0, performance.now() - start),
      unit: 'ms',
      detail,
    });
  }
}

export async function measureFrontendAsync<T>(
  kind: FrontendMetricKind,
  name: string,
  operation: () => Promise<T>,
  detail?: string,
): Promise<T> {
  const start = performance.now();
  try {
    return await operation();
  } finally {
    recordFrontendMetric({
      kind,
      name,
      value: Math.max(0, performance.now() - start),
      unit: 'ms',
      detail,
    });
  }
}

export function installFrontendPerformanceObservers() {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return () => undefined;

  const cleanups: Array<() => void> = [];
  const observers: PerformanceObserver[] = [];

  const observe = (type: string, handler: (entry: PerformanceEntry) => void) => {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) handler(entry);
      });
      observer.observe({ type, buffered: true } as PerformanceObserverInit);
      observers.push(observer);
    } catch {
      // Optional browser performance APIs must never break the application.
    }
  };

  observe('navigation', (entry) => {
    const nav = entry as PerformanceNavigationTiming;
    recordFrontendMetric({
      kind: 'navigation',
      name: 'document-load',
      value: nav.loadEventEnd > 0 ? nav.loadEventEnd : nav.duration,
      unit: 'ms',
      route: window.location.pathname,
    });
  });

  observe('paint', (entry) => {
    if (entry.name === 'first-contentful-paint') {
      recordFrontendMetric({
        kind: 'performance',
        name: 'first-contentful-paint',
        value: entry.startTime,
        unit: 'ms',
        route: window.location.pathname,
      });
    }
  });

  observe('largest-contentful-paint', (entry) => {
    recordFrontendMetric({
      kind: 'performance',
      name: 'largest-contentful-paint',
      value: entry.startTime,
      unit: 'ms',
      route: window.location.pathname,
    });
  });

  observe('longtask', (entry) => {
    recordFrontendMetric({
      kind: 'performance',
      name: 'long-task',
      value: entry.duration,
      unit: 'ms',
      route: window.location.pathname,
    });
  });

  observe('resource', (entry) => {
    const resource = entry as PerformanceResourceTiming;
    if (!resource.name || resource.duration < 0) return;
    recordFrontendMetric({
      kind: 'resource',
      name: 'resource-load',
      value: resource.duration,
      unit: 'ms',
      route: window.location.pathname,
      detail: resource.initiatorType.slice(0, 32),
    });
  });

  const onError = (event: ErrorEvent) => {
    recordFrontendMetric({
      kind: 'error',
      name: 'uncaught-error',
      value: 1,
      unit: 'count',
      route: window.location.pathname,
      detail: event.message.slice(0, 240),
    });
  };

  const onRejection = (event: PromiseRejectionEvent) => {
    recordFrontendMetric({
      kind: 'error',
      name: 'unhandled-rejection',
      value: 1,
      unit: 'count',
      route: window.location.pathname,
      detail: String(event.reason ?? 'unknown').slice(0, 240),
    });
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  cleanups.push(() => window.removeEventListener('error', onError));
  cleanups.push(() => window.removeEventListener('unhandledrejection', onRejection));

  return () => {
    observers.forEach((observer) => observer.disconnect());
    cleanups.forEach((cleanup) => cleanup());
  };
}
