import { Search } from 'lucide-react';
import { AccessibleIconButton } from './AccessibleIconButton';
import { KeyboardHint } from './KeyboardHint';

export function SearchButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <AccessibleIconButton label="Open operator search" onClick={onClick}>
        <Search className="h-4 w-4" aria-hidden="true" />
      </AccessibleIconButton>
      <KeyboardHint keys={['CTRL', 'K']} label="Control K opens search" />
    </div>
  );
}
