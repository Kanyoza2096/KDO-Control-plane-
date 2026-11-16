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
  const [engine, setEngine] = useState<'general' | 'director' | 'guardian' | 'council' | 'ai_brain' | 'content'>('general');

  const sendMessage = async () => {
    if (!input.trim() || thinking) return;
    const userMsgText = input;
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, sender: 'user', text: userMsgText, timestamp: 'Just now' };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    try {
      const history = messages.slice(-12).map((message) => ({
        role: message.sender === 'assistant' ? 'assistant' : 'user',
        content: message.text,
      }));
      const response = await runGovernedCommand('ai.chat', {
        message: userMsgText,
        context: { engine, history },
      });
      if (!response.ok) throw new Error(response.message);
      const responseData = response.data && typeof response.data === 'object' ? response.data as Record<string, unknown> : {};
      const aiMsg: ChatMsg = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: (typeof responseData.reply === 'string' ? responseData.reply : null) || response.message || 'The backend returned no assistant response.',
        timestamp: 'Just now'
      };
      setMessages((prev) => [...prev, aiMsg]);
      showToast(`Response received from ${engine.replace('_', ' ')} conversation.`);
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
            Multi-turn conversations with KDO intelligence engines. Operational actions remain separately governed.
          </p>
        </div>
        <Badge variant="cyan" size="md">
          <Sparkles className="w-3.5 h-3.5 mr-1" />
          Provider-routed conversation
        </Badge>
      </div>

      <Card variant="glass" className="p-4 flex flex-col justify-between h-[620px] font-mono text-xs">
        <div className="mb-3 flex flex-wrap items-center gap-3 border-b border-white/5 pb-3">
          <label htmlFor="kdo-chat-engine" className="text-[10px] uppercase tracking-wider text-slate-400">Conversation engine</label>
          <select id="kdo-chat-engine" value={engine} onChange={(event) => setEngine(event.target.value as typeof engine)} disabled={thinking} className="min-w-[180px] rounded-lg border border-cyan-500/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400">
            <option value="general">General intelligence</option>
            <option value="director">Director · strategy advisor</option>
            <option value="guardian">Guardian · security advisor</option>
            <option value="council">Council · deliberation</option>
            <option value="ai_brain">AI Brain · intelligence</option>
            <option value="content">Content Engine · writing</option>
          </select>
          <span className="text-[10px] text-slate-500">Conversation context only · no direct execution authority</span>
        </div>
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
            placeholder={`Chat with ${engine === 'ai_brain' ? 'AI Brain' : engine === 'general' ? 'KDO Intelligence' : engine[0].toUpperCase() + engine.slice(1)}. Ask a question or continue the conversation...`}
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

