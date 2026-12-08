'use client';

import Image from 'next/image';
import { ThemeSelector } from '@/components/ui/theme-selector';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { DigitalClock } from '@/components/ui/digital-clock';
import { useKdo } from './provider';
import { getPanelCapability } from './capabilities';
import { getKdoSignInUrl } from './mode';
import { StatusPill } from './ui';

export function KdoHeader({ panelId }: { panelId: string }) {
  const { connection, refresh, phase } = useKdo();
  const label = getPanelCapability(panelId).label;

  const tone = connection === 'connected' ? 'connected' : connection === 'unauthorized' ? 'warning' : 'danger';
  const text = phase === 'loading' ? 'connecting' : connection.replace('_', ' ');

  return (
    <header className="relative z-50 h-14 shrink-0 border-b border-border bg-card/80 px-3 backdrop-blur-xs md:px-4">
      <div className="flex h-full items-center gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image
            src="/kdo-icon.svg"
            alt="KDO Command Center"
            width={28}
            height={28}
            className="h-7 w-7 rounded md:hidden"
            unoptimized
          />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-foreground">{label}</div>
            <div className="truncate text-2xs text-muted-foreground">KDO Command Center</div>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2">
          <StatusPill tone={tone}>{text}</StatusPill>
          {connection === 'unauthorized' ? (
            <a
              href={getKdoSignInUrl()}
              className="rounded border border-border px-2 py-1 text-2xs text-muted-foreground hover:bg-secondary"
            >
              Sign in via KDO
            </a>
          ) : null}
          <button
            type="button"
            onClick={refresh}
            disabled={phase === 'loading'}
            className="rounded border border-border px-2 py-1 text-2xs text-muted-foreground hover:bg-secondary disabled:opacity-50"
          >
            Refresh
          </button>
          <div className="hidden items-center gap-1.5 sm:flex">
            <ThemeSelector />
            <LanguageSwitcher />
            <DigitalClock />
          </div>
        </div>
      </div>
    </header>
  );
}
