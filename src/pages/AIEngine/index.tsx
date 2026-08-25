import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { AIEngineHeader } from './AIEngineHeader';
import { AIEngineStats } from './AIEngineStats';
import { InferenceControls } from './InferenceControls';
import { InferenceOutput } from './InferenceOutput';

export function AIEnginePage() {
  const { showToast } = useStore();
  const [selectedModel, setSelectedModel] = useState('kdo-reasoning-70b');
  const [temperature, setTemperature] = useState(0.7);
  const [topP, setTopP] = useState(0.95);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [prompt, setPrompt] = useState('Explain the consensus divergence in proposal RFC-702 and suggest latency optimizations.');
  const [output, setOutput] = useState('');
  const [inferencing, setInferencing] = useState(false);

  const runInference = () => {
    if (!prompt) return;
    setInferencing(true);
    setOutput('');
    setTimeout(() => {
      setOutput(`[KDO NEURAL INFERENCE RUNNER]
Model: ${selectedModel} | Temp: ${temperature} | Top_P: ${topP}

ANALYSIS:
1. Proposal RFC-702 optimizes ingress socket buffers via eBPF XDP hook routing.
2. Latency delta will drop from ~4.2ms to ~1.8ms under 50k req/s burst pressure.
3. Zero-risk consensus achieved across 4/4 validator nodes with memory footprint overhead < 14MB.

RECOMMENDATION:
Authorize dynamic throttling rollout to Cryo-Zone B with 10% canary traffic.`);
      setInferencing(false);
      showToast('Inference output generated with 240 tokens/sec throughput');
    }, 1000);
  };

  return (
    <PageContainer>
      <AIEngineHeader />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AIEngineStats />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <InferenceControls
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
          temperature={temperature}
          setTemperature={setTemperature}
          topP={topP}
          setTopP={setTopP}
          maxTokens={maxTokens}
          setMaxTokens={setMaxTokens}
        />

        <div className="lg:col-span-2">
          <InferenceOutput
            prompt={prompt}
            setPrompt={setPrompt}
            output={output}
            inferencing={inferencing}
            onRunInference={runInference}
          />
        </div>
      </div>
    </PageContainer>
  );
}
