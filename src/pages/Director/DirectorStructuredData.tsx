import type { ReactNode } from 'react';

function humanizeKey(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function recordTitle(value: any, index: number): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return `Record ${index + 1}`;
  const candidate = value.title ?? value.name ?? value.label ?? value.capability ?? value.task_id ?? value.id ?? value.key;
  return typeof candidate === 'string' && candidate.trim() ? candidate : `Record ${index + 1}`;
}

function Scalar({ value }: { value: any }) {
  if (value == null || value === '') return <span className="text-slate-500 italic">Not supplied</span>;
  if (typeof value === 'boolean') return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${value ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200' : 'border-slate-600/70 bg-slate-800/70 text-slate-300'}`}>{value ? 'Yes' : 'No'}</span>;
  if (typeof value === 'number') return <span className="font-medium tabular-nums text-slate-100">{value.toLocaleString()}</span>;
  if (typeof value === 'string') return <span className="whitespace-pre-wrap break-words text-slate-200">{value}</span>;
  return <span className="break-words text-slate-300">{String(value)}</span>;
}

function FieldValue({ value, depth }: { value: any; depth: number }): ReactNode {
  if (value == null || typeof value !== 'object') return <Scalar value={value}/>;
  return <DirectorStructuredData value={value} depth={depth + 1}/>;
}

export function DirectorStructuredData({ value, depth = 0 }: { value: any; depth?: number }) {
  if (value == null || value === '') return <Scalar value={value}/>;
  if (typeof value !== 'object') return <Scalar value={value}/>;

  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-slate-500 italic">None reported</span>;
    const primitiveItems = value.every((item) => item == null || typeof item !== 'object');
    if (primitiveItems) {
      return <div className="flex min-w-0 flex-wrap gap-1.5">{value.map((item, index) => <span key={index} className="max-w-full min-w-0 break-words rounded-md border border-white/10 bg-slate-900/70 px-2 py-1 text-[11px]"><Scalar value={item}/></span>)}</div>;
    }
    return <div className={`space-y-2 ${depth > 0 ? 'mt-1' : ''}`}>{value.map((item, index) => (
      <details key={String(item?.id ?? item?.name ?? item?.task_id ?? index)} className="group/record min-w-0 max-w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/45">
        <summary className="flex min-w-0 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2.5 hover:bg-white/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
          <span className="min-w-0 flex-1 break-words text-[11px] font-medium text-slate-100">{recordTitle(item, index)}</span>
          <span className="shrink-0 text-[9px] uppercase tracking-wider text-slate-500">Record {index + 1}</span>
        </summary>
        <div className="min-w-0 max-w-full border-t border-white/5 p-3"><FieldValue value={item} depth={depth}/></div>
      </details>
    ))}</div>;
  }

  const entries = Object.entries(value).filter(([key]) => !['raw', 'raw_payload', 'debug', 'stack'].includes(key.toLowerCase()));
  if (!entries.length) return <span className="text-slate-500 italic">No displayable fields</span>;
  return <dl className={`grid min-w-0 grid-cols-1 gap-2 ${depth === 0 ? 'md:grid-cols-2' : 'sm:grid-cols-2'}`}>
    {entries.map(([key, item]) => (
      <div key={key} className="min-w-0 max-w-full rounded-lg border border-white/[0.07] bg-slate-900/55 px-3 py-2.5">
        <dt className="mb-1.5 text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">{humanizeKey(key)}</dt>
        <dd className="min-w-0 break-words text-[11px] leading-relaxed"><FieldValue value={item} depth={depth}/></dd>
      </div>
    ))}
  </dl>;
}
