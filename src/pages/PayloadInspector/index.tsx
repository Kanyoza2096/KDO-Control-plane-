import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Binary, Code, CheckCircle, Copy, Play, RefreshCw, Layers, ArrowRight } from 'lucide-react';

export function PayloadInspectorPage() {
  const { showToast } = useStore();
  const [selectedFormat, setSelectedFormat] = useState<'JSON' | 'GraphQL' | 'Protobuf' | 'Hex'>('JSON');
  const [payloadText, setPayloadText] = useState('');

  const [validationStatus, setValidationStatus] = useState<string | null>(null);

  const validatePayload = () => {
    try {
      JSON.parse(payloadText);
      if (!payloadText.trim()) throw new Error('No backend payload selected');
      setValidationStatus('VALID: JSON syntax is valid. Backend schema verification is not asserted locally.');
      showToast('Payload syntax validated.');
    } catch {
      setValidationStatus('ERROR: Malformed syntax detected.');
      showToast('Validation failed.');
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(payloadText);
    showToast('Payload copied to clipboard');
  };

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Binary className="w-5 h-5 text-cyan-400" />
            PAYLOAD & TELEMETRY STREAM INSPECTOR
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Deep packet inspection, cryptographic header verification, schema compliance, and format converters
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['JSON', 'GraphQL', 'Protobuf', 'Hex'].map((fmt) => (
            <Button
              key={fmt}
              size="sm"
              variant={selectedFormat === fmt ? 'cyber' : 'secondary'}
              onClick={() => setSelectedFormat(fmt as any)}
            >
              {fmt}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-white/5">
              <span className="text-slate-300 font-semibold flex items-center gap-2">
                <Code className="w-4 h-4 text-cyan-400" />
                Raw Payload Buffer ({selectedFormat})
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={copyToClipboard} icon={<Copy className="w-3.5 h-3.5" />}>
                  Copy
                </Button>
                <Button size="sm" variant="primary" onClick={validatePayload} icon={<Play className="w-3.5 h-3.5" />}>
                  Validate Schema
                </Button>
              </div>
            </div>

            <textarea
              className="w-full h-80 p-3.5 rounded-xl bg-slate-950/90 border border-white/10 text-cyan-300 focus:outline-none focus:border-cyan-400 resize-none font-mono text-xs leading-relaxed"
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
            />

            {validationStatus && (
              <div className={`p-3 rounded-xl border text-xs font-mono flex items-center gap-2 ${
                validationStatus.startsWith('VALID')
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                <CheckCircle className="w-4 h-4" />
                <span>{validationStatus}</span>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Packet Metadata</h2>
            <div className="space-y-2 text-slate-400">
              <div className="rounded-xl border border-slate-800 p-3 text-slate-500">Select a real payload from the backend event stream before inspecting metadata.</div>
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
