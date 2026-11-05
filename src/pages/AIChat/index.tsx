import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';

interface ChatMsg {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export function AIChatPage() {
  const { showToast } = useStore();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || thinking) return;
    const userMsgText = input;
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, sender: 'user', text: userMsgText, timestamp: 'Just now' };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    try {
      const response = await runGovernedCommand('ai.chat', { message: userMsgText });
      if (!response.ok) throw new Error(response.message);
      const responseData = response.data && typeof response.data === 'object' ? response.data as Record<string, unknown> : {};
      const aiMsg: ChatMsg = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: (typeof responseData.reply === 'string' ? responseData.reply : null) || response.message || 'The backend returned no assistant response.',
        timestamp: 'Just now'
      };
      setMessages((prev) => [...prev, aiMsg]);
      showToast('Engine response received from Kanyoza Backend.');
    } catch (err: any) {
      showToast(`AI Chat error: ${err.message}`);
    } finally {
      setThinking(false);
    }
  };

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Bot className="w-5 h-5 text-cyan-400" />
            AI INFRASTRUCTURE ASSISTANT & COPILOT
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Natural language cluster operations, automated root-cause analysis, and runbook generation
          </p>
        </div>
        <Badge variant="cyan" size="md">
          <Sparkles className="w-3.5 h-3.5 mr-1" />
          Neural Reasoning Active
        </Badge>
      </div>

      <Card variant="glass" className="p-4 flex flex-col justify-between h-[560px] font-mono text-xs">
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`p-3.5 rounded-2xl max-w-[80%] whitespace-pre-wrap leading-relaxed text-xs ${
                  m.sender === 'user'
                    ? 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-100 font-sans'
                    : 'bg-white/5 border border-white/5 text-slate-200 font-mono'
                }`}
              >
                {m.text}
              </div>

              {m.sender === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {thinking && (
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono p-2">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Synthesizing cluster diagnostics from Kanyoza Engine...</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pt-3 border-t border-white/5">
          <Input
            placeholder="Ask AI Copilot to investigate logs, run queries, or rebalance cluster load..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            className="flex-1 font-mono"
          />
          <Button onClick={sendMessage} variant="primary" icon={<Send className="w-4 h-4" />}>
            Send
          </Button>
        </div>
      </Card>
    </PageContainer>
  );
}

