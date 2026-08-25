import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Plus, Calendar } from 'lucide-react';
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
          Compose & Schedule Broadcast
        </h2>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-slate-400 block mb-1">Target Channel</label>
          <select
            value={newChannel}
            onChange={(e) => setNewChannel(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-400"
          >
            <option value="X/Twitter">X / Twitter</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Discord">Discord Community</option>
            <option value="Blog">Technical Blog</option>
          </select>
        </div>

        <div>
          <label className="text-slate-400 block mb-1">Post Content / Headline</label>
          <textarea
            placeholder="Write your release announcement, cluster update, or technical summary..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full h-28 p-3 rounded-xl bg-slate-950/80 border border-white/10 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-400 resize-none"
          />
        </div>

        <Button onClick={handleAdd} variant="primary" className="w-full" icon={<Calendar className="w-3.5 h-3.5" />}>
          Schedule Broadcast
        </Button>
      </div>
    </Card>
  );
}
