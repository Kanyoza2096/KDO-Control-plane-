import React from 'react';
import { cn } from '../../lib/utils';

// ─── Span definitions ───────────────────────────────────────────────────────
// Single source of truth for grid placement. Nothing else in this file should
// know how spans map to Tailwind classes — keep it here so renames propagate.

type SpanKey =
  | 'hero'
  | 'medium'
  | 'medium-tall'
  | 'stat'
  | 'tall'
  | 'tall-3'
  | 'wide'
  | 'wide-2'
  | 'col-3'
  | 'full';

const SPAN_CLASSES: Record<SpanKey, string> = {
  hero: 'md:col-span-2 md:row-span-3 min-h-[280px] sm:min-h-[320px] md:min-h-0',
  medium: 'md:col-span-2 md:row-span-2 min-h-[220px] sm:min-h-[240px] md:min-h-0',
  'medium-tall': 'md:col-span-2 md:row-span-4 min-h-[300px] sm:min-h-[360px] md:min-h-0',
  stat: 'md:col-span-1 md:row-span-1 min-h-[125px] md:min-h-0',
  tall: 'md:col-span-1 md:row-span-2 min-h-[220px] sm:min-h-[240px] md:min-h-0',
  'tall-3': 'md:col-span-1 md:row-span-3 min-h-[280px] sm:min-h-[320px] md:min-h-0',
  wide: 'md:col-span-4 md:row-span-1 min-h-[125px] md:min-h-0',
  'wide-2': 'md:col-span-4 md:row-span-2 min-h-[220px] sm:min-h-[240px] md:min-h-0',
  'col-3': 'md:col-span-3 md:row-span-2 min-h-[220px] sm:min-h-[240px] md:min-h-0',
  full: 'md:col-span-4 md:row-span-3 min-h-[280px] sm:min-h-[320px] md:min-h-0',
};

// ─── BentoGrid ──────────────────────────────────────────────────────────────

export interface BentoGridProps {
  children: React.ReactNode;
  className?: string;
  /** Optional accessible label for screen readers. */
  'aria-label'?: string;
  /** Optional layout role override. Defaults to `list` when items are present. */
  role?: 'list' | 'group' | 'region';
}

export function BentoGrid({
  children,
  className,
  'aria-label': ariaLabel,
  role = 'list',
}: BentoGridProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 md:grid-cols-4 md:auto-rows-[135px] gap-4 w-full',
        className,
      )}
      role={role}
      aria-label={ariaLabel}
    >
      {children}
    </div>
  );
}

// ─── BentoItem ──────────────────────────────────────────────────────────────

export interface BentoItemProps {
  children: React.ReactNode;
  /** Grid placement. Defaults to `stat` (1×1). */
  span?: SpanKey;
  className?: string;
  /** Optional accessible label for screen readers. */
  'aria-label'?: string;
  /**
   * When true, the wrapper becomes focusable and behaves as a button-like
   * surface. Only use this when the item's click target is the entire card.
   * For simpler cases, wrap the interactive element inside the children.
   */
  interactive?: boolean;
  /** Required when `interactive` is true — fires on click / Enter / Space. */
  onClick?: () => void;
  /** Optional role override. Defaults to `listitem` in grid context. */
  role?: React.AriaRole;
}

export function BentoItem({
  children,
  span = 'stat',
  className,
  'aria-label': ariaLabel,
  interactive = false,
  onClick,
  role = 'listitem',
}: BentoItemProps) {
  const spanClasses = SPAN_CLASSES[span];

  // Defensive: if `interactive` is true but no handler is provided, log once
  // in dev rather than silently rendering a focusable no-op.
  React.useEffect(() => {
    if (import.meta.env.DEV && interactive && !onClick) {
      // eslint-disable-next-line no-console
      console.warn(
        '[BentoItem] interactive={true} requires onClick — the item will be non-functional.',
      );
    }
  }, [interactive, onClick]);

  // Keyboard handler — mirrors the semantics of a button when interactive.
  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive || !onClick) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onClick();
      }
    },
    [interactive, onClick],
  );

  const isInteractive = interactive && typeof onClick === 'function';

  return (
    <div
      className={cn(
        'h-full w-full flex flex-col',
        spanClasses,
        isInteractive && 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40 rounded-xl',
        className,
      )}
      role={isInteractive ? 'button' : role}
      tabIndex={isInteractive ? 0 : undefined}
      aria-label={ariaLabel}
      onClick={isInteractive ? onClick : undefined}
      onKeyDown={isInteractive ? handleKeyDown : undefined}
    >
      {children}
    </div>
  );
}
