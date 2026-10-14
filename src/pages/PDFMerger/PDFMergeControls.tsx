import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Layers, Download, Sparkles, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface PDFMergeControlsProps {
  selectedCount: number;
  merging: boolean;
  mergedSuccess: boolean;
  onMerge: () => void;
}

export function PDFMergeControls({ selectedCount, merging, mergedSuccess, onMerge }: PDFMergeControlsProps) {
  const { showToast } = useStore();

  return (
    <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <span className="font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          Merge Execution
        </span>
        <Badge variant={selectedCount >= 2 ? 'success' : 'outline'} size="sm">
          {selectedCount} SELECTED
        </Badge>
      </div>

      <div className="space-y-2 text-slate-400 text-[11px]">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>WASM SIMD client-side pipeline</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Lossless raster table vectorization</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Zero unencrypted cloud storage</span>
        </div>
      </div>

      <Button
        variant="primary"
        className="w-full"
        onClick={onMerge}
        disabled={merging}
        icon={merging ? <Sparkles className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
      >
        {merging ? 'Stitching Documents...' : `Merge ${selectedCount} Documents`}
      </Button>

      {mergedSuccess && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Merge Completed (8.3 MB)
          </div>
          <Button
            size="sm"
            variant="secondary"
            className="w-full"
            onClick={() => showToast('Downloading stitched unified document...')}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Download Unified PDF
          </Button>
        </div>
      )}
    </Card>
  );
}
