import { MemoryRouter } from 'react-router-dom';
import { DirectorRoutes } from './routes';

export function DirectorRoot() {
  return (
    <MemoryRouter initialEntries={['/director']}>
      <DirectorRoutes />
    </MemoryRouter>
  );
}

export default DirectorRoot;
