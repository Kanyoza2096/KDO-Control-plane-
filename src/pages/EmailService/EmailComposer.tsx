import { useState, FormEvent } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Send, FileText } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface EmailComposerProps {
  onSend: (recipient: string, subject: string, template: string) => void;
}

export function EmailComposer({ onSend }: EmailComposerProps) {
  const { showToast } = useStore();
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [template, setTemplate] = useState('ALERT_TRANSACTION_SUMMARY');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!recipient || !subject) {
      showToast('Please provide recipient email and subject.');
      return;
    }
    onSend(recipient, subject, template);
    setRecipient('');
    setSubject('');
  };

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center gap-2 border-b border-white/5 pb-2">
        <Send className="w-4 h-4 text-cyan-400" />
        <span className="font-bold text-slate-200 uppercase tracking-wider">
          Transactional Dispatch Form
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <label htmlFor="email-recipient" className="text-[11px] text-slate-400">Recipient Email Address</label>
          <Input
            id="email-recipient"
            type="email"
            placeholder="security-ops@enterprise.io"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="email-subject" className="text-[11px] text-slate-400">Subject Line</label>
          <Input
            id="email-subject"
            placeholder="[CRITICAL] P1 Security Anomaly Triggered..."
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="email-template" className="text-[11px] text-slate-400">Template Identifier</label>
          <select
            id="email-template"
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className="w-full px-3 py-2 bg-slate-950/80 border border-white/10 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-cyan-500/50"
          >
            <option value="CRITICAL_SECURITY_ALERT">CRITICAL_SECURITY_ALERT</option>
            <option value="ALERT_TRANSACTION_SUMMARY">ALERT_TRANSACTION_SUMMARY</option>
            <option value="OPS_DAILY_DIGEST">OPS_DAILY_DIGEST</option>
            <option value="INVOICE_BILLING_SUMMARY">INVOICE_BILLING_SUMMARY</option>
            <option value="DEV_ERROR_ALERT">DEV_ERROR_ALERT</option>
          </select>
        </div>

        <div className="pt-2">
          <Button type="submit" variant="primary" className="w-full" icon={<Send className="w-3.5 h-3.5" />}>
            Dispatch Transactional Email
          </Button>
        </div>
      </form>
    </Card>
  );
}
