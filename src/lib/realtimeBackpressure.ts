export interface RealtimeEvent<T = unknown> {
  id: string;
  type: string;
  sequence: number;
  receivedAt: number;
  payload: T;
}

export interface BackpressureConfig {
  maxQueueSize: number;
  maxBatchSize: number;
  flushIntervalMs: number;
  coalesceWindowMs: number;
}

export interface DrainResult<T> {
  events: RealtimeEvent<T>[];
  dropped: number;
  coalesced: number;
}

const DEFAULT_CONFIG: BackpressureConfig = {
  maxQueueSize: 2_000,
  maxBatchSize: 100,
  flushIntervalMs: 50,
  coalesceWindowMs: 100,
};

export class RealtimeBackpressureQueue<T = unknown> {
  private readonly queue: RealtimeEvent<T>[] = [];
  private droppedCount = 0;
  private coalescedCount = 0;
  private lastSequence = -1;
  private readonly config: BackpressureConfig;

  constructor(config: Partial<BackpressureConfig> = {}) {
    this.config = {
      ...DEFAULT_CONFIG,
      ...config,
      maxQueueSize: Math.max(1, Math.floor(config.maxQueueSize ?? DEFAULT_CONFIG.maxQueueSize)),
      maxBatchSize: Math.max(1, Math.floor(config.maxBatchSize ?? DEFAULT_CONFIG.maxBatchSize)),
      flushIntervalMs: Math.max(1, Math.floor(config.flushIntervalMs ?? DEFAULT_CONFIG.flushIntervalMs)),
      coalesceWindowMs: Math.max(0, Math.floor(config.coalesceWindowMs ?? DEFAULT_CONFIG.coalesceWindowMs)),
    };
  }

  push(event: RealtimeEvent<T>): boolean {
    if (!event.id || !event.type || !Number.isSafeInteger(event.sequence) || event.sequence < 0) {
      return false;
    }

    if (event.sequence <= this.lastSequence) {
      this.droppedCount += 1;
      return false;
    }

    this.lastSequence = event.sequence;

    if (this.queue.length >= this.config.maxQueueSize) {
      this.queue.shift();
      this.droppedCount += 1;
    }

    this.queue.push(event);
    return true;
  }

  drain(now = Date.now()): DrainResult<T> {
    const batch = this.queue.splice(0, this.config.maxBatchSize);
    if (batch.length === 0) {
      return { events: [], dropped: this.takeDropped(), coalesced: this.takeCoalesced() };
    }

    const output: RealtimeEvent<T>[] = [];
    let previous: RealtimeEvent<T> | undefined;

    for (const event of batch) {
      if (
        previous &&
        event.type === previous.type &&
        event.receivedAt - previous.receivedAt <= this.config.coalesceWindowMs
      ) {
        output[output.length - 1] = event;
        this.coalescedCount += 1;
        previous = event;
        continue;
      }

      output.push(event);
      previous = event;
    }

    return {
      events: output,
      dropped: this.takeDropped(),
      coalesced: this.takeCoalesced(),
    };
  }

  size(): number {
    return this.queue.length;
  }

  get maxQueueSize(): number {
    return this.config.maxQueueSize;
  }

  get flushIntervalMs(): number {
    return this.config.flushIntervalMs;
  }

  private takeDropped(): number {
    const count = this.droppedCount;
    this.droppedCount = 0;
    return count;
  }

  private takeCoalesced(): number {
    const count = this.coalescedCount;
    this.coalescedCount = 0;
    return count;
  }
}

export function createRealtimeEvent<T>(
  id: string,
  type: string,
  sequence: number,
  payload: T,
  receivedAt = Date.now(),
): RealtimeEvent<T> {
  return { id, type, sequence, payload, receivedAt };
}
