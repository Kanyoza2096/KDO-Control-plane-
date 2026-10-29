import { cn } from '../../lib/utils';
import { accessibilityTokens } from '../../lib/accessibility';

export function SkipNavigation({
  targetId = 'main-content',
}: {
  targetId?: string;
}) {
  return (
    <a
      href={`#${targetId}`}
      className={cn(
        'fixed left-3 top-3 z-[100] -translate-y-24 rounded-lg border border-cyan-400/30 bg-[#080c14] px-4 py-3 font-mono text-[9px] font-bold tracking-[0.08em] text-cyan-200 transition-transform focus:translate-y-0 motion-reduce:transition-none',
        accessibilityTokens.focusRing,
      )}
    >
      SKIP TO MAIN CONTENT
    </a>
  );
}
