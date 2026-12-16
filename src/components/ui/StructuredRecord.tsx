import { describeFieldLabel, describeFieldValue } from '../../lib/activityLanguage';

type StructuredRecordProps = {
  value: unknown;
  emptyLabel?: string;
  className?: string;
  depth?: number;
};

const OMIT_KEYS = new Set(['raw', 'raw_payload', 'debug', 'stack', '__proto__']);

function display(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Not supplied';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isFinite(value) ? value.toLocaleString() : 'Not supplied';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    if (!value.length) return 'None recorded';
    if (value.every((item) => item === null || ['string', 'number', 'boolean'].includes(typeof item))) return value.map(String).join(' · ');
    return value.length + ' records';
  }
  return 'Structured detail';
}

function fieldsOf(value: unknown): Array<{ key: string; label: string; value: unknown }> {
  if (Array.isArray(value)) return value.map((item, index) => ({ key: String(index), label: 'Record ' + (index + 1), value: item }));
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value as Record<string, unknown>)
    .filter(([key]) => !OMIT_KEYS.has(key.toLowerCase()))
    .filter(([, item]) => item === null || ['string', 'number', 'boolean'].includes(typeof item) || Array.isArray(item) || (item && typeof item === 'object'))
    .map(([key, item]) => ({ key, label: describeFieldLabel(key), value: item }));
}

export function StructuredRecord({ value, emptyLabel = 'No structured evidence was supplied.', className = '', depth = 0 }: StructuredRecordProps) {
  const fields = fieldsOf(value);
  if (!fields.length) return <div className={`rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-500 ${className}`}>{emptyLabel}</div>;
  return <div className={`grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 ${className}`}>
    {fields.map(({ key, label, value: fieldValue }) => {
      const expandable = fieldValue !== null && typeof fieldValue === 'object' && depth < 2;
      const nestedCount = Array.isArray(fieldValue) ? fieldValue.length : expandable ? Object.keys(fieldValue as object).length : 0;
      return <article key={key} className="min-w-0 rounded-xl border border-white/[.07] bg-black/15 p-3">
        <div className="text-[9px] font-mono uppercase tracking-[.12em] text-slate-500">{label}</div>
        {expandable ? <details className="mt-1">
          <summary className="cursor-pointer break-words text-xs leading-5 text-cyan-200">{display(fieldValue)} · view {nestedCount} details</summary>
          <StructuredRecord value={fieldValue} depth={depth + 1} className="mt-2"/>
        </details> : <div className="mt-1 break-words text-xs leading-5 text-slate-200">{/(^|_)(id|uuid)$/.test(key.toLowerCase()) && typeof fieldValue === 'string' && fieldValue.length > 28 ? <details><summary className="cursor-pointer">{describeFieldValue(key, fieldValue)}</summary><code className="mt-2 block break-all text-[10px] text-slate-500">{fieldValue}</code></details> : describeFieldValue(key, fieldValue)}</div>}
      </article>;
    })}
  </div>;
}
