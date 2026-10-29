import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Binary, Code, CheckCircle, Copy, Play, Trash2, AlertTriangle } from 'lucide-react';

export function PayloadInspectorPage() {
  const { showToast } = useStore();
  const [selectedFormat, setSelectedFormat] = useState<'JSON' | 'GraphQL' | 'Protobuf' | 'Hex'>('JSON');
  const [payloadText, setPayloadText] = useState('');

  const [validationStatus, setValidationStatus] = useState<{ kind: 'valid' | 'error' | 'info'; message: string } | null>(null);

  const validatePayload = () => {
    const value = payloadText.trim();
    if (!value) {
      setValidationStatus({ kind: 'error', message: 'No payload entered. Paste or type a payload before validating.' });
      return;
    }
    if (selectedFormat === 'JSON') {
      try {
        JSON.parse(value);
        setValidationStatus({ kind: 'valid', message: 'JSON syntax is valid. This local check does not verify a backend schema or business rules.' });
      } catch (error) {
        setValidationStatus({ kind: 'error', message: `Invalid JSON: ${error instanceof Error ? error.message : 'syntax error'}` });
      }
      return;
    }
    if (selectedFormat === 'Hex') {
      const compact = value.replace(/\s+/g, '').replace(/^0x/i, '');
      if (!/^(?:[0-9a-fA-F]{2})+$/.test(compact)) {
        setValidationStatus({ kind: 'error', message: 'Hex input must contain complete byte pairs (0–9, A–F); whitespace is allowed.' });
      } else {
        setValidationStatus({ kind: 'valid', message: `Hex byte syntax is valid (${compact.length / 2} bytes). No packet semantics are inferred.` });
      }
      return;
    }
    if (selectedFormat === 'GraphQL') {
      const stack: string[] = [];
      const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
      let inString = false;
      let escaped = false;
      for (const ch of value) {
        if (inString) {
          if (escaped) escaped = false;
          else if (ch === '\\') escaped = true;
          else if (ch === '"') inString = false;
          continue;
        }
        if (ch === '"') { inString = true; continue; }
        if ('([{'.includes(ch)) stack.push(ch);
        else if (')]}'.includes(ch)) {
          if (stack.pop() !== pairs[ch]) {
            setValidationStatus({ kind: 'error', message: 'GraphQL delimiter mismatch detected.' });
            return;
          }
        }
      }
      if (inString || stack.length) {
        setValidationStatus({ kind: 'error', message: 'GraphQL has an unterminated string or unbalanced delimiters.' });
        return;
      }
      if (!/^(?:query|mutation|subscription|fragment|\{|#)/.test(value)) {
        setValidationStatus({ kind: 'info', message: 'Delimiters are balanced, but the text does not begin with a recognizable GraphQL operation. Full grammar/schema validation is not available locally.' });
        return;
      }
      setValidationStatus({ kind: 'valid', message: 'Basic GraphQL delimiter/operation checks passed. Full grammar and server-schema validation are not performed.' });
      return;
    }
    setValidationStatus({ kind: 'info', message: 'Protobuf validation requires the matching .proto schema or descriptor. This page will not label arbitrary bytes as valid Protobuf.' });
  };

  const copyToClipboard = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(payloadText);
      showToast('Payload copied to clipboard');
    } catch {
      setValidationStatus({ kind: 'error', message: 'Clipboard access failed. Check browser permissions or copy the text manually.' });
    }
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
            Local payload syntax checks. No live packet capture, cryptographic verification, or backend schema validation is connected.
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
                <Button size="sm" variant="outline" onClick={() => { setPayloadText(''); setValidationStatus(null); }} icon={<Trash2 className="w-3.5 h-3.5" />}>Clear</Button>
                <Button size="sm" variant="primary" onClick={validatePayload} icon={<Play className="w-3.5 h-3.5" />}>
                  Check Syntax
                </Button>
              </div>
            </div>

            <textarea
              className="w-full h-80 p-3.5 rounded-xl bg-slate-950/90 border border-white/10 text-cyan-300 focus:outline-none focus:border-cyan-400 resize-none font-mono text-xs leading-relaxed"
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
            />

            {validationStatus && (
              <div role="status" aria-live="polite" className={`p-3 rounded-xl border text-xs font-mono flex items-start gap-2 ${
                validationStatus.kind === 'valid' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : validationStatus.kind === 'info' ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                {validationStatus.kind === 'valid' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                <span>{validationStatus.message}</span>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Packet Metadata</h2>
            <div className="space-y-2 text-slate-400">
              <div className="rounded-xl border border-slate-800 p-3 space-y-2">
                <div className="text-slate-400">Source: <span className="text-amber-300">Local editor</span></div>
                <div className="text-slate-400">Characters: <span className="text-slate-200">{payloadText.length.toLocaleString()}</span></div>
                <div className="text-slate-400">UTF-8 bytes: <span className="text-slate-200">{new TextEncoder().encode(payloadText).length.toLocaleString()}</span></div>
                <div className="text-slate-500 leading-relaxed">No live backend stream is connected. These values describe only the text entered here; they are not server telemetry or packet metadata.</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
