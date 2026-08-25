import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { EmailServiceHeader } from './EmailServiceHeader';
import { EmailServiceStats } from './EmailServiceStats';
import { EmailComposer } from './EmailComposer';
import { EmailDeliveryLogs } from './EmailDeliveryLogs';
import { EmailTemplateList } from './EmailTemplateList';
import { EmailLog } from './types';

export function EmailServicePage() {
  const { showToast } = useStore();
  const [logs, setLogs] = useState<EmailLog[]>([]);

  const handleSend = (recipient: string, subject: string, template: string) => {
    const newLog: EmailLog = {
      id: `mail-${Date.now()}`,
      recipient,
      subject,
      template,
      status: 'delivered',
      timestamp: 'Just now',
      latencyMs: Math.floor(120 + Math.random() * 100)
    };
    setLogs([newLog, ...logs]);
    showToast(`Test dispatch queued for ${recipient}`);
  };

  return (
    <PageContainer>
      <EmailServiceHeader />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <EmailServiceStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <EmailDeliveryLogs logs={logs} />
        </BentoItem>

        <BentoItem span="tall-3">
          <div className="space-y-4">
            <EmailComposer onSend={handleSend} />
            <EmailTemplateList />
          </div>
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
