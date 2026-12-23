import { Card } from '../../components/ui/Card';
import { Sliders } from 'lucide-react';

interface InferenceControlsProps {
  selectedModel: string;
  setSelectedModel: (m: string) => void;
  temperature: number;
  setTemperature: (t: number) => void;
  topP: number;
  setTopP: (p: number) => void;
  maxTokens: number;
  setMaxTokens: (n: number) => void;
  modelOptions: string[];
  modelConfigLoading: boolean;
}

export function InferenceControls({
  selectedModel,
  setSelectedModel,
  temperature,
  setTemperature,
  topP,
  setTopP,
  maxTokens,
  setMaxTokens,
  modelOptions,
  modelConfigLoading,
}: InferenceControlsProps) {
  return (
    <Card variant="glass" className="p-4 space-y-4 text-xs font-mono">
      <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
        <Sliders className="w-4 h-4 text-cyan-400" />
        Inference Parameters
      </h2>

      <div className="space-y-3">
        <div>
          <label htmlFor="inference-model" className="text-slate-400 block mb-1">Target Neural Architecture</label>
          <select
            id="inference-model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            disabled={modelConfigLoading || !modelOptions.length}
            className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-cyan-300 text-xs font-mono focus:outline-none focus:border-cyan-400 disabled:opacity-60"
          >
            {modelConfigLoading ? (
              <option value="">Loading authoritative model registry…</option>
            ) : modelOptions.length ? (
              modelOptions.map((model) => <option key={model} value={model}>{model}</option>)
            ) : (
              <option value="">No backend model exposed</option>
            )}
          </select>
        </div>

        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Sampling Temperature</span>
            <span className="text-cyan-400 font-bold">{temperature}</span>
          </div>
          <input
            type="range"
            min="0.0"
            max="1.5"
            step="0.05"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Top-P Nucleus</span>
            <span className="text-cyan-400 font-bold">{topP}</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="1.0"
            step="0.05"
            value={topP}
            onChange={(e) => setTopP(parseFloat(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Max Token Limit</span>
            <span className="text-cyan-400 font-bold">{maxTokens}</span>
          </div>
          <input
            type="range"
            min="512"
            max="8192"
            step="512"
            value={maxTokens}
            onChange={(e) => setMaxTokens(parseInt(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </div>
      </div>
    </Card>
  );
}
