import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Plus } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface PostComposerProps {
  onAddPost: (title: string, channel: 'X/Twitter' | 'LinkedIn' | 'Discord' | 'Blog') => void;
}

export function PostComposer({ onAddPost }: PostComposerProps) {
  const { showToast } = useStore();
  const [newTitle, setNewTitle] = useState('');
  const [newChannel, setNewChannel] = useState<'X/Twitter' | 'LinkedIn' | 'Discord' | 'Blog'>('X/Twitter');

  const handleAdd = () => {
    if (!newTitle.trim()) {
      showToast('Please enter post headline/content.');
      return;
    }
    onAddPost(newTitle, newChannel);
    setNewTitle('');
  };

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center gap-2 pb-2 border-b border-white/5">
        <Plus className="w-4 h-4 text-cyan-400" />
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
          Compose Draft Post
        </h2>
      </div>

      <div className="space-y-3">
        <div>
          <label htmlFor="post-channel" className="text-slate-400 block mb-1">Target Channel</label>
          <select
            id="post-channel"
            value={newChannel}
            onChange={(e) => setNewChannel(e.target.value as any)}
            className="w-full min-h-11 px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-slate-200 text-xs font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <option value="X/Twitter">X / Twitter</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Discord">Discord Community</option>
            <option value="Blog">Technical Blog</option>
          </select>
        </div>

        <div>
          <label htmlFor="post-content" className="text-slate-400 block mb-1">Draft Content / Headline *</label>
          <textarea
            id="post-content"
            placeholder="Write the content for your draft…"
            required
            maxLength={5000}
            aria-label="Draft post content"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full min-h-28 p-3 rounded-xl bg-slate-950/80 border border-white/10 text-slate-200 text-xs font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 resize-y"
          />
        </div>

        <Button onClick={handleAdd} variant="primary" className="w-full" icon={<Plus className="w-3.5 h-3.5" />}>
          Create Draft Post
        </Button>
      </div>
    </Card>
  );
}
