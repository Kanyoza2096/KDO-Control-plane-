/** Extract user-visible assistant text only from explicit response fields. Command status messages are not model output. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function extractAssistantResponse(value: unknown): string | null {
  const queue: unknown[] = [value];
  for (let index = 0; index < queue.length && index < 8; index += 1) {
    const candidate = queue[index];
    if (!isRecord(candidate)) continue;
    for (const key of ['reply', 'output', 'text', 'content', 'response']) {
      const text = candidate[key];
      if (typeof text === 'string' && text.trim()) return text.trim();
    }
    for (const key of ['data', 'result', 'response']) {
      const nested = candidate[key];
      if (isRecord(nested)) queue.push(nested);
    }
  }
  return null;
}
