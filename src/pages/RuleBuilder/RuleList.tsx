import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Rule } from './types';
import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface RuleListProps {
  rules: Rule[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (name: string) => void;
}

export function RuleList({ rules, onToggle, onDelete, onAdd }: RuleListProps) {
  const [newRuleName, setNewRuleName] = useState('');

  const handleAdd = () => {
    if (!newRuleName.trim()) return;
    onAdd(newRuleName);
    setNewRuleName('');
  };

  return (
    <Card variant="glass" className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Input
          placeholder="Enter new rule name (e.g. Geo-IP Redirection)..."
          value={newRuleName}
          onChange={(e) => setNewRuleName(e.target.value)}
          className="flex-1"
        />
        <Button onClick={handleAdd} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Add Rule
        </Button>
      </div>

      <div className="space-y-3">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-cyan-500/30 transition-all"
          >
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-slate-200">{rule.name}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  Priority #{rule.priority}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                <span className="text-purple-400 font-bold">{rule.condition}</span>
                <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-white/5">{rule.field}</span>
                <span className="text-amber-400">{rule.operator}</span>
                <span className="px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-white/5">{rule.value}</span>
                <span className="text-emerald-400 font-bold">THEN</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">{rule.action}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant={rule.active ? 'cyber' : 'secondary'}
                onClick={() => onToggle(rule.id)}
              >
                {rule.active ? 'Enabled' : 'Disabled'}
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => onDelete(rule.id)}
                icon={<Trash2 className="w-3.5 h-3.5" />}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
