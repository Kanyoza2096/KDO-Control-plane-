import { useEffect, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import api from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { AIEngineHeader } from './AIEngineHeader';
import { AIEngineStats } from './AIEngineStats';
import { InferenceControls } from './InferenceControls';
import { InferenceOutput } from './InferenceOutput';

export function AIEnginePage() {
  const { showToast } = useStore();
  const [selectedModel, setSelectedModel] = useState('');
  const [modelOptions, setModelOptions] = useState<string[]>([]);
  const [modelConfigLoading, setModelConfigLoading] = useState(true);
  const [temperature, setTemperature] = useState(0.7);
  const [topP, setTopP] = useState(0.95);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [inferencing, setInferencing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const config: any = await api.getAIConfig();
        const payload = config?.data ?? config ?? {};
        const candidates = [
          ...(Array.isArray(payload.models) ? payload.models : []),
          ...(Array.isArray(payload.available_models) ? payload.available_models : []),
        ]
          .map((m: any) => typeof m === 'string' ? m : m?.id ?? m?.name ?? m?.model)
          .filter((m: any): m is string => Boolean(m));
        const configured = payload.model ?? payload.gemini_model;
        const options = Array.from(new Set([...(configured ? [String(configured)] : []), ...candidates]));
        if (!cancelled) {
          setModelOptions(options);
          setSelectedModel((current) => current || options[0] || '');
        }
      } catch {
        if (!cancelled) {
          setModelOptions([]);
          setSelectedModel('');
        }
      } finally {
        if (!cancelled) setModelConfigLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const runInference = async () => {
    if (!prompt.trim() || !selectedModel) {
      showToast('No authoritative AI model is exposed by the backend.');
      return;
    }
    setInferencing(true);
    setOutput('');
    try {
      const result = await runGovernedCommand('ai.chat', { message: prompt, model: selectedModel, temperature, top_p: topP, max_tokens: maxTokens });
      if (!result.ok) throw new Error(result.message);
      const resultData = result.data && typeof result.data === 'object' ? result.data as Record<string, unknown> : {};
      const reply = resultData.reply ?? result.message;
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
    <div className="kdo-phase7-ai-engine">
    <PageContainer className="elite-ai-engine-page">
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
          modelOptions={modelOptions}
          modelConfigLoading={modelConfigLoading}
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
    </div>
  );
}
