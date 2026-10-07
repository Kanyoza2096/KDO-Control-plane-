/** Render backend values without ever leaking JavaScript's "[object Object]". */
export function displayValue(value: unknown, fallback = 'UNKNOWN'): string {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    if (value.length === 0) return 'NONE';
    const primitive = value.every((item) => ['string', 'number', 'boolean'].includes(typeof item));
    return primitive ? value.map(String).join(', ') : `${value.length} ITEMS`;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of ['label', 'name', 'status', 'state', 'message', 'detail', 'id', 'value']) {
      const candidate = record[key];
      if (candidate !== null && candidate !== undefined && typeof candidate !== 'object') return String(candidate);
    }
    return 'OBJECT — INSPECT EVIDENCE';
  }
  return fallback;
}
