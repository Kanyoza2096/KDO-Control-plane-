import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { semanticToneClasses, type SemanticTone } from '../../lib/designTokens';

interface StatusPillProps {
  label: string;
  tone?: SemanticTone;
  icon?: ReactNode;
  className?: string;
}

export function StatusPill({
  label,
  tone = 'neutral',
  icon,
  className,
}: StatusPillProps) {
  return (
    <span
      className={cn(
        'inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[8px] font-bold tracking-[0.1em]',
        semanticToneClasses[tone],
        className,
      )}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}
