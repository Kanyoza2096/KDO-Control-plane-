import { Badge } from '../../components/ui/Badge';
import { Sliders } from 'lucide-react';

interface RuleBuilderHeaderProps {
  activeCount: number;
}

export function RuleBuilderHeader({ activeCount }: RuleBuilderHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Sliders className="w-5 h-5 text-cyan-400" />
          RULES AND AUTOMATION
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Create, review, enable, and disable workspace automation rules through the backend business-automation API.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="cyan" size="md">
          {activeCount} Active Rules
        </Badge>
      </div>
    </div>
  );
}
