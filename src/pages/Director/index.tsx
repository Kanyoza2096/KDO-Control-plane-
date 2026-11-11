import { DirectorWorkspace } from './DirectorWorkspace';

/**
 * Registered Director page entry point.
 * Keep the executive workspace as the single canonical Director experience;
 * legacy subsystem visualisations remain available to the dedicated system
 * surfaces rather than competing with the operator navigation.
 */
export function DirectorPage() {
  return <DirectorWorkspace />;
}

export default DirectorPage;
