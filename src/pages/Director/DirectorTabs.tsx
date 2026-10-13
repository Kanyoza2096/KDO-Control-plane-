import { useDirectorNavigation } from './directorNavigation';

const TABS = [
  { to: '/director', label: 'Overview' },
  { to: '/director/system', label: 'System' },
  { to: '/director/activity', label: 'Activity' },
  { to: '/director/learning', label: 'Learning' },
  { to: '/director/capabilities', label: 'Capabilities' },
  { to: '/director/diagnostics', label: 'Diagnostics' },
];

export function DirectorTabs() {
  const { path, navigate } = useDirectorNavigation();
  return (
    <nav className="director-tabs mt-4 flex flex-wrap gap-1 border-b border-white/10 pb-2" aria-label="Director sections">
      {TABS.map((tab) => {
        const active = path === tab.to;
        return (
          <button key={tab.to} type="button" aria-current={active ? 'page' : undefined} onClick={() => navigate(tab.to)}
            className={['rounded px-3 py-1.5 text-sm transition', active ? 'bg-white/10 text-zinc-100' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'].join(' ')}>
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
