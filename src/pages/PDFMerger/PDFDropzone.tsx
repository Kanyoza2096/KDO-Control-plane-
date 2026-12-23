import { UploadCloud } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function PDFDropzone() {
  const { showToast } = useStore();

  return (
    <button
      type="button"
      onClick={() => showToast('PDF file selection dialog opened')}
      className="w-full p-6 border-2 border-dashed border-white/10 hover:border-cyan-500/40 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-white/[0.02]"
    >
      <UploadCloud className="w-8 h-8 text-cyan-400 mb-2" />
      <span className="text-sm font-semibold text-slate-200">Drag & Drop PDF documents or browse files</span>
      <span className="text-xs text-slate-500 font-mono mt-1">Supports encrypted PDFs, vector schematics, and raw prints</span>
    </button>
  );
}
