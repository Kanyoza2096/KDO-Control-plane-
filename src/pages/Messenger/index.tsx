import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { MessageSquare, Send, Hash, Users, Shield, Terminal, Clock, Sparkles } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface ChatMessage {
  id: string;
  sender: string;
  role: string;
  text: string;
  timestamp: string;
  channel: string;
}

export function MessengerPage() {
  const { showToast } = useStore();
  const [activeChannel, setActiveChannel] = useState('#incident-command');
  const [inputText, setInputText] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    const msg: ChatMessage = {
      id: `m-${Date.now()}`,
      sender: 'Operator-Admin',
      role: 'Executive Admin',
      text: inputText,
      timestamp: 'Just now',
      channel: activeChannel
    };
    setMessages([...messages, msg]);
    setInputText('');
    showToast(`Dispatched message to ${activeChannel}`);
  };

  const channelMessages = messages.filter(m => m.channel === activeChannel);

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['messages', 'live']}
        fetcher={() => api.getMessages()}
        listKeys={['messages','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <MessageSquare className="w-5 h-5 text-cyan-400" />
            OPERATIONS MESSENGER & COMMAND INTERCOM
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Encrypted inter-agent communication, tactical channels, incident coordination, and live dispatch
          </p>
        </div>
        <Badge variant="cyan" size="md">
          mTLS Inter-Agent Comms
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Channels sidebar */}
        <Card variant="glass" className="p-3 space-y-3 font-mono text-xs">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block px-2">Channels</span>
          <div className="space-y-1">
            {['#incident-command', '#infrastructure', '#governance-vote', '#ai-agents'].map((ch) => (
              <button
                key={ch}
                onClick={() => setActiveChannel(ch)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left cursor-pointer transition-all ${
                  activeChannel === ch
                    ? 'bg-white/10 text-cyan-400 font-bold border border-white/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Hash className="w-3.5 h-3.5" />
                <span>{ch.replace('#', '')}</span>
              </button>
            ))}
          </div>
        </Card>

        {/* Chat area */}
        <Card variant="glass" className="lg:col-span-3 p-4 flex flex-col justify-between h-[520px] font-mono text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-white/5">
            <span className="font-bold text-slate-200 flex items-center gap-2">
              <Hash className="w-4 h-4 text-cyan-400" />
              {activeChannel}
            </span>
            <span className="text-emerald-400 text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 status-live" />
              LIVE DISPATCH
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 my-3 pr-2">
            {channelMessages.map((msg) => (
              <div key={msg.id} className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-cyan-300">{msg.sender}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 text-slate-400 border border-white/5">
                      {msg.role}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500">{msg.timestamp}</span>
                </div>
                <p className="text-slate-200 text-xs font-sans leading-relaxed">{msg.text}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-white/5">
            <Input
              placeholder={`Transmit message to ${activeChannel}...`}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1"
            />
            <Button onClick={handleSend} variant="primary" icon={<Send className="w-4 h-4" />}>
              Send
            </Button>
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}