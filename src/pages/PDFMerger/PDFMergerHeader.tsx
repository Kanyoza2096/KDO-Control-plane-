import { Badge } from '../../components/ui/Badge';
import { Layers, ShieldCheck } from 'lucide-react';

export function PDFMergerHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Layers className="w-5 h-5 text-cyan-400" />
          PDF TOOLS
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Document utilities. Processing availability and outcomes must be confirmed by the connected backend.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline" size="md">
          Backend execution required
        </Badge>
      </div>
    </div>
  );
}
