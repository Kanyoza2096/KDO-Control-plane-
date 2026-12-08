import { useDirectorSnapshot } from '../../pages/Director/useDirectorSnapshot';
import { useStore } from '../../store/useStore';
import { DirectorMissionLinkView } from './DirectorMissionLinkView';

export function DirectorMissionLink() {
  const snapshot = useDirectorSnapshot(30_000);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  return <DirectorMissionLinkView snapshot={snapshot} onOpen={() => setCurrentPage('director')} />;
}
