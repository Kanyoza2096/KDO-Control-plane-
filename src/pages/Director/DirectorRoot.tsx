import { DirectorNavigationProvider } from './directorNavigation';
import { DirectorRoutes } from './routes';

export function DirectorRoot() {
  return (
    <DirectorNavigationProvider>
      <DirectorRoutes />
    </DirectorNavigationProvider>
  );
}

export default DirectorRoot;
