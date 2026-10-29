import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { accessibilityTokens } from '../../lib/accessibility';

interface AccessibleIconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

export function AccessibleIconButton({
  label,
  children,
  className,
  type = 'button',
  ...props
}: AccessibleIconButtonProps) {
  return (
    <button
      {...props}
      type={type}
      aria-label={label}
      className={cn(
        accessibilityTokens.touchTarget,
        accessibilityTokens.focusRing,
        'inline-flex items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/5 hover:text-white motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
    >
      {children}
    </button>
  );
}
