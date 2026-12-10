import { DirectorDeck } from './DirectorDeck';
import { useDirectorCore } from './useDirectorCore';
import './director-experience.css';
import './director-command-deck.css';

/** Canonical Director executive command deck. */
export function DirectorPage() {
  const core = useDirectorCore();
  return <DirectorDeck core={core} />;
}

export default DirectorPage;
