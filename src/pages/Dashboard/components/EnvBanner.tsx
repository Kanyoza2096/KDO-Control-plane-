import { cn } from '../../../lib/utils';

type Environment = 'production' | 'staging' | 'development';

interface EnvBannerProps {
  environment: Environment;
}

const COPY: Record<Environment, { label: string; className: string; aria: string }> = {
  production: {
    label: 'Production',
    className: 'bg-rose-500/15 text-rose-200 border-rose-500/40',
    aria: 'You are viewing the production environment. Actions take real effect.',
  },
  staging: {
    label: 'Staging',
    className: 'bg-amber-500/15 text-amber-200 border-amber-500/40',
    aria: 'You are viewing the staging environment.',
  },
  development: {
    label: 'Development',
    className: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
    aria: 'You are viewing the development environment.',
  },
};

export function EnvBanner({ environment }: EnvBannerProps) {
  const { label, className, aria } = COPY[environment];

  return (
    <div
      role="status"
      aria-label={aria}
      className={cn(
        'flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium',
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            environment === 'production' && 'bg-rose-400',
            environment === 'staging' && 'bg-amber-400',
            environment === 'development' && 'bg-slate-400',
          )}
          aria-hidden="true"
        />
        <span>
          <span className="font-semibold">{label}</span>
          {environment === 'production' && (
            <span className="text-rose-200/70"> — actions are live</span>
          )}
        </span>
      </div>
      <code className="font-mono text-[10px] opacity-60">env={environment}</code>
    </div>
  );
}
