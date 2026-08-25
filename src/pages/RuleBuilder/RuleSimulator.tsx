import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Rule } from './types';
import { Code2, Play, Sparkles } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface RuleSimulatorProps {
  rules: Rule[];
}

export function RuleSimulator({ rules }: RuleSimulatorProps) {
  const { showToast } = useStore();
  const [testPayload, setTestPayload] = useState('{\n  "response_time_ms": 3200,\n  "tenant_tier": "ENTERPRISE",\n  "client_requests_per_sec": 120\n}');
  const [testResult, setTestResult] = useState<string | null>(null);

  const evaluateRules = () => {
    try {
      const parsed = JSON.parse(testPayload);
      const matched = rules.filter(r => {
        if (!r.active) return false;
        const val = parsed[r.field];
        if (r.operator === 'GREATER_THAN') return Number(val) > Number(r.value);
        if (r.operator === 'EQUALS') return String(val) === String(r.value);
        return false;
      });
      setTestResult(`Matched ${matched.length} rule(s): ${matched.map(m => m.name).join(', ') || 'None'}`);
      showToast('Payload evaluated against active rule engine');
    } catch {
      setTestResult('Error: Invalid JSON payload format');
    }
  };

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5 font-bold">
          <Code2 className="w-4 h-4 text-cyan-400" />
          Live Rule Simulator
        </span>
        <Button size="sm" variant="primary" onClick={evaluateRules} icon={<Play className="w-3 h-3" />}>
          Run Test
        </Button>
      </div>
      <textarea
        className="w-full h-36 p-3 rounded-xl bg-slate-950/80 border border-white/10 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-400 resize-none"
        value={testPayload}
        onChange={(e) => setTestPayload(e.target.value)}
      />
      {testResult && (
        <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs font-mono text-cyan-200 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <span>{testResult}</span>
        </div>
      )}
    </Card>
  );
}
