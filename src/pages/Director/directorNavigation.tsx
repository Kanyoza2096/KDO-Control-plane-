import { createContext, useContext, useState, type ReactNode } from 'react';

const DIRECTOR_PATHS = new Set([
  '/director', '/director/system', '/director/activity',
  '/director/learning', '/director/capabilities', '/director/diagnostics',
]);

type DirectorNavigationValue = { path: string; navigate: (path: string) => void };
const DirectorNavigationContext = createContext<DirectorNavigationValue | null>(null);

export function DirectorNavigationProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState('/director');
  const navigate = (nextPath: string) => setPath(DIRECTOR_PATHS.has(nextPath) ? nextPath : '/director');
  return <DirectorNavigationContext.Provider value={{ path, navigate }}>{children}</DirectorNavigationContext.Provider>;
}

export function useDirectorNavigation(): DirectorNavigationValue {
  const value = useContext(DirectorNavigationContext);
  if (!value) throw new Error('Director navigation must be used inside DirectorNavigationProvider.');
  return value;
}
