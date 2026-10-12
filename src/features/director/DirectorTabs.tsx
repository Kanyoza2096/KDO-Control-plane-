// frontend/src/features/director/DirectorTabs.tsx
import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/director',            label: 'Overview',     end: true },
  { to: '/director/system',     label: 'System' },
  { to: '/director/activity',   label: 'Activity' },
  { to: '/director/learning',   label: 'Learning' },
  { to: '/director/capabilities', label: 'Capabilities' },
  { to: '/director/diagnostics', label: 'Diagnostics' },
];

export function DirectorTabs() {
  return (
    <nav className="director-tabs flex flex-wrap gap-1 border-b border-white/10 pb-2">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          className={({ isActive }) =>
            [
              'rounded px-3 py-1.5 text-sm transition',
              isActive
                ? 'bg-white/10 text-zinc-100'
                : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200',
            ].join(' ')
          }
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
