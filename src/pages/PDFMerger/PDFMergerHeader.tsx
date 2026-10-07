import { Badge } from '../../components/ui/Badge';
import { Layers, ShieldCheck } from 'lucide-react';

export function PDFMergerHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Layers className="w-5 h-5 text-cyan-400" />
          PDF ENGINE & DOCUMENT MERGER
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Client-side WASM document stitching, OCR table parsing, and cryptographic watermarking
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="cyan" size="md">
          WASM Micro-Engine 3.4
        </Badge>
      </div>
    </div>
  );
}
