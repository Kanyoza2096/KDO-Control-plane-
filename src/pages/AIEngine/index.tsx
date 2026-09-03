import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import api from '../../lib/apiClient';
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

  const runInference = async () => {
    if (!prompt.trim()) return;
    setInferencing(true);
    setOutput('');
    try {
      const result = await api.aiChat(prompt, { model: selectedModel, temperature, top_p: topP, max_tokens: maxTokens });
      const reply = result?.reply ?? result?.data?.reply ?? result?.message;
      if (!reply) throw new Error('Backend returned no inference output');
      setOutput(String(reply));
      showToast('Inference completed by backend.');
    } catch (error: any) {
      setOutput(`INFERENCE FAILED\n\n${String(error?.message || error)}`);
      showToast('Inference failed.');
    } finally {
      setInferencing(false);
    }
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
