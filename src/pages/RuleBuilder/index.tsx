import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { RuleBuilderHeader } from './RuleBuilderHeader';
import { RuleBuilderStats } from './RuleBuilderStats';
import { RuleList } from './RuleList';
import { RuleSimulator } from './RuleSimulator';
import { RuleEngineMetrics } from './RuleEngineMetrics';
import { Rule } from './types';

export function RuleBuilderPage() {
  const { showToast } = useStore();
  const [rules, setRules] = useState<Rule[]>([]);

  const toggleRule = (id: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, active: !r.active } : r));
    showToast('Rule status updated');
  };

  const deleteRule = (id: string) => {
    setRules(rules.filter(r => r.id !== id));
    showToast('Rule removed');
  };

  const addRule = (newRuleName: string) => {
    const rule: Rule = {
      id: `rule-${Date.now()}`,
      name: newRuleName,
      condition: 'IF',
      field: 'status_code',
      operator: 'EQUALS',
      value: '500',
      action: 'SEND_SLACK_ALERT',
      active: true,
      priority: rules.length + 1
    };
    setRules([...rules, rule]);
    showToast('New automation rule added');
  };

  return (
    <PageContainer>
      <RuleBuilderHeader activeCount={rules.filter(r => r.active).length} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <RuleBuilderStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <RuleList rules={rules} onToggle={toggleRule} onDelete={deleteRule} onAdd={addRule} />
        </BentoItem>

        <BentoItem span="tall-3">
          <div className="space-y-4">
            <RuleSimulator rules={rules} />
            <RuleEngineMetrics />
          </div>
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
