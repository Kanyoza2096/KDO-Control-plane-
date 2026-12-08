'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { NavRail } from '@/components/layout/nav-rail';
import { useMissionControl } from '@/store';
import { KdoHeader } from './kdo-header';
import { PanelGate } from './panel-gate';
import { useKdo } from './provider';
import { getKdoSignInUrl } from './mode';

function normalizePanel(pathname: string): string {
  if (!pathname || pathname === '/') return 'overview';
  const raw = pathname.replace(/^\/+/, '').split('/')[0];
  if (!raw) return 'overview';
  return raw === 'sessions' ? 'chat' : raw;
}

function ConnectionBanner() {
  const { connection, connectionReason } = useKdo();
  if (connection === 'connected') return null;

  const tone = connection === 'unauthorized'
    ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
    : 'border-border bg-secondary/40 text-muted-foreground';

  return (
    <div className={`border-b px-4 py-2 text-xs ${tone}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">KDO gateway: {connection.replace('_', ' ')}.</span>
        {connectionReason ? <span className="text-muted-foreground">{connectionReason}</span> : null}
        {connection === 'unauthorized' ? (
          <a href={getKdoSignInUrl()} className="underline underline-offset-2">Sign in via KDO Control Center</a>
        ) : null}
        <span className="text-2xs text-muted-foreground/70">
          Upstream KDO Command Center local runtime, SQLite, gateway, terminal, and filesystem APIs are disabled in this build.
        </span>
      </div>
    </div>
  );
}

export function KdoHome() {
  const pathname = usePathname();
  const activeTab = useMissionControl((state) => state.activeTab);
  const setActiveTab = useMissionControl((state) => state.setActiveTab);

  useEffect(() => {
    // Show the complete preserved navigation catalogue in this adoption trial.
    useMissionControl.setState({ dashboardMode: 'full', interfaceMode: 'full' });
  }, []);

  useEffect(() => {
    setActiveTab(normalizePanel(pathname || '/'));
  }, [pathname, setActiveTab]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <a
        href="#kdo-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <NavRail />
      <div className="flex min-w-0 flex-1 flex-col">
        <KdoHeader panelId={activeTab} />
        <ConnectionBanner />
        <main id="kdo-main" role="main" className="flex-1 overflow-auto pb-16 md:pb-0">
          <PanelGate panelId={activeTab} />
        </main>
      </div>
    </div>
  );
}
