'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Unknown({ label = 'Unknown' }: { label?: string }) {
  return <span className="text-muted-foreground/60">{label}</span>;
}

export function formatNumber(value: number | null | undefined): ReactNode {
  if (value === null || value === undefined || !Number.isFinite(value)) return <Unknown />;
  return value.toLocaleString();
}

export function formatUptime(seconds: number | null | undefined): ReactNode {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return <Unknown />;
  const total = Math.floor(seconds);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const parts = [] as string[];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(' ');
}

export function formatTimestamp(value: string | null | undefined): ReactNode {
  if (!value) return <Unknown />;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <Unknown />;
  return date.toLocaleString();
}

export function KdoCard({
  title,
  source,
  observedAt,
  tone = 'default',
  children,
  className,
}: {
  title: string;
  source?: string;
  observedAt?: string;
  tone?: 'default' | 'warning' | 'danger' | 'success';
  children: ReactNode;
  className?: string;
}) {
  const toneClass = {
    default: 'border-border',
    warning: 'border-amber-500/30',
    danger: 'border-red-500/30',
    success: 'border-emerald-500/30',
  }[tone];

  return (
    <section className={cn('rounded-lg border bg-card p-4', toneClass, className)}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <div className="text-right">
          {source ? <div className="text-2xs font-mono text-muted-foreground/70">{source}</div> : null}
          {observedAt ? <div className="text-2xs text-muted-foreground/50">observed {formatTimestamp(observedAt)}</div> : null}
        </div>
      </header>
      {children}
    </section>
  );
}

export function KdoField({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/40 py-1.5 last:border-b-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-right text-xs font-medium text-foreground">{value}</span>
      {hint ? <span className="sr-only">{hint}</span> : null}
    </div>
  );
}

export function StatusPill({ tone, children }: { tone: 'connected' | 'warning' | 'danger' | 'neutral'; children: ReactNode }) {
  const cls = {
    connected: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    warning: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    danger: 'border-red-500/30 bg-red-500/10 text-red-300',
    neutral: 'border-border bg-secondary/40 text-muted-foreground',
  }[tone];
  return (
    <span className={cn('inline-flex items-center gap-1 rounded border px-2 py-0.5 text-2xs font-medium', cls)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', {
        connected: 'bg-emerald-400',
        warning: 'bg-amber-400',
        danger: 'bg-red-400',
        neutral: 'bg-muted-foreground',
      }[tone])} />
      {children}
    </span>
  );
}
