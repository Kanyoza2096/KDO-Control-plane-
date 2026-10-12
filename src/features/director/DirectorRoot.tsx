// frontend/src/features/director/DirectorRoot.tsx
import { MemoryRouter } from 'react-router-dom';
import { DirectorRoutes } from './routes';

/**
 * Scoped router for the Director surface.
 *
 * The parent app still navigates via `setCurrentPage('director')`; when that
 * fires, this component mounts and provides a nested router for /director/*.
 * When the app migrates to global React Router, replace <MemoryRouter> with
 * the app router and this becomes a normal <Routes> subtree.
 */
export function DirectorRoot() {
  return (
    <MemoryRouter initialEntries={['/director']}>
      <DirectorRoutes />
    </MemoryRouter>
  );
}

export default DirectorRoot;
