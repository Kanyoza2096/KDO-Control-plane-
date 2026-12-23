import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Terminal, Play, Sparkles } from 'lucide-react';
import { StructuredRecord } from '../../components/ui/StructuredRecord';

function parseStructuredOutput(value: string): unknown | null {
  try {
    const parsed = JSON.parse(value);
    return parsed !== null && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

interface InferenceOutputProps {
  prompt: string;
  setPrompt: (p: string) => void;
  output: string;
  inferencing: boolean;
  onRunInference: () => void;
}

export function InferenceOutput({
  prompt,
  setPrompt,
  output,
  inferencing,
  onRunInference,
}: InferenceOutputProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyan-400" />
          Interactive Generation Console
        </h2>
        <Badge variant={inferencing ? 'warning' : output ? 'cyan' : 'secondary'} size="sm">
          {inferencing ? 'GENERATING STREAM...' : output ? 'OUTPUT AVAILABLE' : 'AWAITING INFERENCE'}
        </Badge>
      </div>

      <div className="space-y-2">
        <label htmlFor="inference-prompt" className="text-slate-400 block text-[11px]">System Reasoning Prompt</label>
        <textarea
          id="inference-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full h-24 p-3 rounded-xl bg-slate-950/80 border border-white/10 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-400 resize-none"
        />
      </div>

      <Button
        onClick={onRunInference}
        disabled={inferencing}
        variant="primary"
        className="w-full"
        icon={inferencing ? <Sparkles className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
      >
        {inferencing ? 'Synthesizing Neural Tokens...' : 'Execute Neural Inference'}
      </Button>

      {output && (
        <div className="pt-2">
          <span className="text-slate-400 block text-[11px] mb-1">Generated Output Stream</span>
          {parseStructuredOutput(output) ? <div className="rounded-xl border border-cyan-500/20 bg-slate-950/70 p-3"><StructuredRecord value={parseStructuredOutput(output)} /></div> : <pre className="overflow-x-auto p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/30 text-cyan-300 text-xs font-mono whitespace-pre-wrap break-words leading-relaxed">{output}</pre>}
        </div>
      )}
    </Card>
  );
}
