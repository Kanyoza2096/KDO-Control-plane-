import { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Sparkles, Wand2 } from 'lucide-react';

interface AITopicGeneratorCardProps {
  onGenerate: (prompt: string) => void;
  isGenerating: boolean;
  initialPrompt?: string;
}

export function AITopicGeneratorCard({ onGenerate, isGenerating, initialPrompt = '' }: AITopicGeneratorCardProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  useEffect(() => { if (initialPrompt) setPrompt(initialPrompt); }, [initialPrompt]);

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2 border-b border-white/5 pb-2">
        <Wand2 className="w-4 h-4 text-purple-400" />
        AI Topic Synthesizer
      </h2>

      <div className="space-y-2">
        <label htmlFor="topic-seed-prompt" className="text-slate-400 block text-[11px]">Domain Context / Seed Prompt</label>
        <textarea
          id="topic-seed-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full h-20 p-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-400 resize-none"
        />
      </div>

      <Button
        onClick={() => onGenerate(prompt)}
        disabled={isGenerating}
        variant="primary"
        className="w-full"
        icon={<Sparkles className="w-4 h-4" />}
      >
        {isGenerating ? 'Synthesizing Topics...' : 'Synthesize Topic Candidate'}
      </Button>
    </Card>
  );
}
