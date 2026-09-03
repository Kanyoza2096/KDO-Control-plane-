import { cn } from '../../lib/utils';
import { announceText, getLiveRegionPriority } from '../../lib/accessibility';

export function LiveRegion({
  message,
  severity = 'info',
  className,
}: {
  message: string;
  severity?: 'info' | 'success' | 'warning' | 'critical';
  className?: string;
}) {
  const safeMessage = announceText(message);
  if (!safeMessage) return null;

  return (
    <div
      className={cn('sr-only', className)}
      role="status"
      aria-live={getLiveRegionPriority(severity)}
      aria-atomic="true"
    >
      {safeMessage}
    </div>
  );
}
