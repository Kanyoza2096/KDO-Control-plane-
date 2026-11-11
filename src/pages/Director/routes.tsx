import { DirectorWorkspace } from './DirectorWorkspace';

/**
 * Compatibility route export.
 * Director navigation is stateful within one workspace so every tab shares
 * the same evidence refresh and command lifecycle context.
 */
export function DirectorRoutes() {
  return <DirectorWorkspace />;
}

export default DirectorRoutes;
