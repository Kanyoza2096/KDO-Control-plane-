import React from 'react';

type StructuredRecordProps = {
  value: unknown;
  emptyLabel?: string;
  className?: string;
};

const OMIT_KEYS = new Set(['raw', 'raw_payload', 'debug', 'stack', '__proto__']);

function humanize(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function display(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Not supplied';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isFinite(value) ? value.toLocaleString() : 'Not supplied';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    if (!value.length) return 'None recorded';
    if (value.every((item) => ['string', 'number', 'boolean'].includes(typeof item))) return value.map(String).join(' · ');
    return `${value.length} records`;
  }
  return 'Structured detail';
}

function fieldsOf(value: unknown): Array<{ key: string; label: string; value: unknown }> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.entries(value as Record<string, unknown>)
    .filter(([key]) => !OMIT_KEYS.has(key.toLowerCase()))
    .filter(([, item]) => item === null || ['string', 'number', 'boolean'].includes(typeof item) || Array.isArray(item) || (item && typeof item === 'object'))
    .map(([key, item]) => ({ key, label: humanize(key), value: item }));
}

export function StructuredRecord({ value, emptyLabel = 'No structured evidence was supplied.', className = '' }: StructuredRecordProps) {
  const fields = fieldsOf(value);
  if (!fields.length) return <div className={`rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-500 ${className}`}>{emptyLabel}</div>;
  return <div className={`grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 ${className}`}>
    {fields.map(({ key, label, value: fieldValue }) => (
      <article key={key} className="min-w-0 rounded-xl border border-white/[.07] bg-black/15 p-3">
        <div className="text-[9px] font-mono uppercase tracking-[.12em] text-slate-500">{label}</div>
        <div className="mt-1 break-words text-xs leading-5 text-slate-200">{display(fieldValue)}</div>
      </article>
    ))}
  </div>;
}
