import type { ReactNode } from 'react';

function humanizeKey(value: string): string {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, (letter) => letter.toUpperCase());
}
export function DirectorStructuredData({ value, depth = 0 }: { value: any; depth?: number }) {
  if (value == null || value === '') return <span className="text-slate-500">Not supplied</span>;
  if (typeof value === 'boolean') return <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] ${value ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-200' : 'border-slate-600 bg-slate-800/60 text-slate-300'}`}>{value ? 'Yes' : 'No'}</span>;
  if (typeof value === 'number') return <span className="font-medium tabular-nums text-slate-100">{value.toLocaleString()}</span>;
  if (typeof value === 'string') return <span className="whitespace-pre-wrap break-words text-slate-300">{value}</span>;
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-slate-500">None reported</span>;
    return <div className="space-y-2">{value.map((item, index) => <div key={String(item?.id ?? item?.name ?? item?.task_id ?? index)} className="rounded-lg border border-white/5 bg-black/15 p-2"><DirectorStructuredData value={item} depth={depth + 1}/></div>)}</div>;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value).filter(([key]) => !['raw', 'raw_payload', 'debug', 'stack'].includes(key.toLowerCase()));
    if (!entries.length) return <span className="text-slate-500">No displayable fields</span>;
    return <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{entries.map(([key, item]) => <div key={key} className="min-w-0 rounded-lg border border-white/5 bg-slate-900/45 p-2.5"><div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">{humanizeKey(key)}</div><div className="text-[11px] leading-relaxed"><DirectorStructuredData value={item} depth={depth + 1}/></div></div>)}</div>;
  }
  return <span className="break-words text-slate-300">{String(value)}</span>;
}
