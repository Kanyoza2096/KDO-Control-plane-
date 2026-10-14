import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { DocumentFile } from './types';
import { FileText, Trash2 } from 'lucide-react';

interface PDFDocumentStackProps {
  files: DocumentFile[];
  onToggleSelect: (id: string) => void;
  onRemove: (id: string) => void;
}

export function PDFDocumentStack({ files, onToggleSelect, onRemove }: PDFDocumentStackProps) {
  const totalSelectedPages = files.reduce((acc, f) => acc + (f.selected ? f.pages : 0), 0);

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2 text-slate-400">
        <span className="font-bold text-slate-200">DOCUMENT STACK ({files.length})</span>
        <span className="text-cyan-400">TOTAL SELECTED PAGES: {totalSelectedPages}</span>
      </div>

      <div className="space-y-2">
        {files.map((file) => (
          <div
            key={file.id}
            className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between gap-3 text-xs font-mono hover:border-white/10 transition-colors"
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={file.selected}
                onChange={() => onToggleSelect(file.id)}
                className="rounded accent-cyan-500 w-4 h-4 cursor-pointer"
              />
              <div className="p-2 rounded-lg bg-slate-900 border border-white/5 text-cyan-400">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <span className="text-slate-200 font-semibold">{file.name}</span>
                <div className="text-[10px] text-slate-500">{file.size} · {file.pages} pages</div>
              </div>
            </div>

            <Button
              size="sm"
              variant="danger"
              onClick={() => onRemove(file.id)}
              icon={<Trash2 className="w-3.5 h-3.5" />}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}
