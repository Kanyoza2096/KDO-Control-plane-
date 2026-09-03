import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { BookOpen, Search, Plus, Database, Sparkles, FileText, CheckCircle2, RefreshCw } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface DocumentDoc {
  id: string;
  title: string;
  category: string;
  chunks: number;
  tokens: string;
  indexedAt: string;
  similarity: string;
}

export function KnowledgeBasePage() {
  const { showToast } = useStore();
  const [search, setSearch] = useState('');

  const [docs, setDocs] = useState<DocumentDoc[]>([]);

  const filtered = docs.filter(d => d.title.toLowerCase().includes(search.toLowerCase()) || d.category.toLowerCase().includes(search.toLowerCase()));

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['knowledge', 'live']}
        fetcher={() => api.getKnowledge()}
        listKeys={['knowledge','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            RAG KNOWLEDGE BASE & VECTOR CHUNKING
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Vector embeddings store, similarity retrieval, hybrid search indexing, and context augmentation
          </p>
        </div>

        <Button onClick={() => showToast('Vector Indexing started...')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Index Document
        </Button>
      </div>

      <Card variant="glass" className="p-4 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-white/5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search vectorized knowledge documents, runbooks, RFCs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div className="space-y-2.5 font-mono text-xs">
          {filtered.map((doc) => (
            <div
              key={doc.id}
              className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-white/10 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span className="font-semibold text-slate-200">{doc.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-white/5">
                    {doc.category}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-slate-400">
                  <span>{doc.chunks} Vector Chunks</span>
                  <span>{doc.tokens} Tokens</span>
                  <span>Indexed: {doc.indexedAt}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Badge variant="cyan">Cosine {doc.similarity}</Badge>
                <Button size="sm" variant="secondary" onClick={() => showToast(`Synchronized chunk ${doc.id}`)}>
                  Sync
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}