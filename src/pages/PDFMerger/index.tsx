import { useRef, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { PDFMergerHeader } from './PDFMergerHeader';
import { PDFMergerStats } from './PDFMergerStats';
import { FileText, UploadCloud, Trash2, Download, LoaderCircle, AlertTriangle } from 'lucide-react';

type MergeResult = { outputName?: string; sizeKb?: number; storageUrl?: string; message?: string };

function unwrap(value: any): any {
  let current = value;
  for (let i = 0; i < 4; i++) {
    if (current && typeof current === 'object' && current.data && typeof current.data === 'object') current = current.data;
    else break;
  }
  return current;
}

export function PDFMergerPage() {
  const { workspaceId, showToast } = useStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<MergeResult | null>(null);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const valid = Array.from(incoming).filter(file => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'));
    const rejected = incoming.length - valid.length;
    if (rejected) setError(`${rejected} file(s) were ignored because they are not PDFs.`);
    else setError('');
    setFiles(current => [...current, ...valid].filter((file, index, all) => all.findIndex(other => other.name === file.name && other.size === file.size && other.lastModified === file.lastModified) === index));
    setResult(null);
  };

  const merge = async () => {
    if (files.length < 2) { setError('Select at least two PDF files.'); return; }
    if (!workspaceId) { setError('No authoritative workspace is bound to this session. Sign in to a workspace before uploading files.'); return; }
    setMerging(true); setError(''); setResult(null);
    const outputName = `merged_${new Date().toISOString().replace(/[:.]/g, '-')}.pdf`;
    try {
      const uploadResponse: any = await api.uploadPDFsForMerger(files, workspaceId, outputName);
      const uploadData = unwrap(uploadResponse);
      const uploaded = Array.isArray(uploadData?.files) ? uploadData.files : [];
      const fileIds = uploaded.map((item: any) => item?.file_id).filter((id: unknown): id is string => typeof id === 'string' && id.length > 0);
      if (fileIds.length !== files.length) throw new Error('The backend did not confirm that every selected PDF was uploaded. No merge was submitted.');
      const executionResponse: any = await api.executePDFMerger(fileIds, workspaceId, outputName);
      const execution = unwrap(executionResponse);
      const outcome = execution?.data && typeof execution.data === 'object' ? execution.data : execution;
      if (execution?.ok === false || outcome?.ok === false || execution?.success === false) throw new Error(execution?.error || outcome?.error || 'The backend did not confirm a successful merge.');
      const storageUrl = outcome?.storage_url ?? outcome?.storageUrl ?? outcome?.download_url ?? outcome?.url;
      if (typeof storageUrl !== 'string' || !/^https?:\/\//i.test(storageUrl)) throw new Error('The backend did not return a verified download URL. The merge result cannot be offered as downloadable.');
      const output = outcome?.output_name ?? outcome?.outputName ?? outputName;
      const size = Number(outcome?.size_kb ?? outcome?.sizeKb);
      setResult({ outputName: String(output), sizeKb: Number.isFinite(size) ? size : undefined, storageUrl, message: execution?.message || outcome?.message });
      showToast('PDF merge was confirmed by the backend.');
    } catch (cause: any) {
      const message = cause?.message || 'PDF processing failed at the backend.';
      setError(message);
      showToast(`PDF merge failed: ${message}`);
    } finally {
      setMerging(false);
    }
  };

  return <PageContainer>
    <PDFMergerHeader />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"><PDFMergerStats /></div>
    <section className="mt-5 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
      <div className="rounded-xl border border-white/10 bg-slate-900/50 p-5 space-y-4">
        <div><h2 className="font-semibold text-slate-100">Merge PDF documents</h2><p className="text-sm text-slate-400 mt-1">Files are uploaded to workspace-scoped storage and processed by the backend PDF merger. Maximum 20 files per request and 100 MB total.</p></div>
        <input ref={inputRef} type="file" accept="application/pdf,.pdf" multiple className="hidden" onChange={event => { addFiles(event.target.files); event.currentTarget.value = ''; }} />
        <button type="button" onClick={() => inputRef.current?.click()} className="w-full rounded-xl border-2 border-dashed border-white/15 hover:border-cyan-500/50 bg-slate-950/40 p-8 flex flex-col items-center gap-2 text-slate-200"><UploadCloud className="w-8 h-8 text-cyan-400" /><span className="font-medium">Choose PDF files</span><span className="text-xs text-slate-500">Select two or more documents to merge</span></button>
        {files.length > 0 && <div className="space-y-2"><div className="text-xs uppercase tracking-wide text-slate-500">Selected files ({files.length})</div>{files.map((file,index) => <div key={`${file.name}-${file.size}-${file.lastModified}`} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 p-3"><div className="flex items-center gap-3 min-w-0"><FileText className="w-4 h-4 text-cyan-400 shrink-0" /><div className="min-w-0"><div className="text-sm text-slate-200 truncate">{file.name}</div><div className="text-xs text-slate-500">{(file.size/1024/1024).toFixed(2)} MB</div></div></div><button type="button" onClick={() => setFiles(current => current.filter((_,i)=>i!==index))} aria-label={`Remove ${file.name}`} className="p-2 text-slate-400 hover:text-red-400"><Trash2 className="w-4 h-4" /></button></div>)}</div>}
        {error && <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 flex gap-2"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />{error}</div>}
        <button type="button" onClick={merge} disabled={merging || files.length < 2} className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-semibold py-3 flex items-center justify-center gap-2">{merging ? <><LoaderCircle className="w-4 h-4 animate-spin" /> Processing with backend…</> : `Merge ${files.length} PDF${files.length === 1 ? '' : 's'}`}</button>
      </div>
      <aside className="rounded-xl border border-white/10 bg-slate-900/50 p-5 space-y-3"><h2 className="font-semibold text-slate-100">Processing result</h2>{!result ? <p className="text-sm text-slate-400">No completed merge is available in this session. A result appears here only after the backend confirms it and returns a download URL.</p> : <div className="space-y-3"><div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3"><div className="text-sm font-medium text-emerald-300">Backend confirmed output</div><div className="mt-1 text-sm text-slate-100 break-all">{result.outputName}</div>{result.sizeKb !== undefined && <div className="text-xs text-slate-400 mt-1">{result.sizeKb} KB</div>}</div><a href={result.storageUrl} target="_blank" rel="noreferrer" className="w-full rounded-lg border border-white/10 px-3 py-2 text-sm text-cyan-300 hover:bg-white/5 flex items-center justify-center gap-2"><Download className="w-4 h-4" /> Open merged PDF</a></div>}</aside>
    </section>
  </PageContainer>;
}
