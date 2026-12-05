import { useEffect, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { Bot, Send, Sparkles, User, Plus, MessageSquare, ArrowRight, Network, Activity } from 'lucide-react';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { api } from '../../lib/apiClient';

type Engine = 'general' | 'director' | 'guardian' | 'council' | 'ai_brain' | 'content';
interface ChatActionProposal {
  status: 'ready' | 'needs_clarification' | 'not_proposed';
  engine: Engine;
  action_key?: 'director_plan' | 'guardian_scan' | 'content_topic';
  action_label?: string;
  risk_level?: 'low' | 'medium';
  title?: string;
  description?: string;
  category?: string;
  success_criteria?: string[];
  constraints?: string[];
  clarifying_question?: string;
  governance_note?: string;
  executed?: boolean;
}

interface ChatMsg {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  evidenceLabel?: string;
  actionProposal?: ChatActionProposal;
  actionState?: string;
}
interface ConversationSummary {
  id: string;
  engine: Engine;
  title: string;
  updated_at: string;
}

function responsePayload(response: any): Record<string, any> {
  const first = response?.data && typeof response.data === 'object' ? response.data : {};
  return first?.data && typeof first.data === 'object' ? first.data : first;
}

function formatEvidenceLabel(responseData: Record<string, any>): string {
  const sources = responseData.engine_context_sources;
  const tables = Array.isArray(sources?.tables) ? sources.tables : [];
  if (!tables.length) return 'No additional workspace evidence attached';

  const statuses = sources?.status && typeof sources.status === 'object'
    ? Object.entries(sources.status).map(([table, value]: [string, any]) =>
        `${table}: ${value.status}${typeof value.records === 'number' ? ` (${value.records})` : ''}`)
    : [];
  const freshness = responseData.engine_context_observed_at
    ? new Date(responseData.engine_context_observed_at).toLocaleTimeString()
    : 'time unavailable';
  const coverage = sources.partial ? 'PARTIAL EVIDENCE' : 'Evidence sources queried';
  const collaboration = responseData.collaboration?.enabled
    ? ` · Director collaboration · ${(responseData.collaboration.consultations || []).map((item: any) => `${item.engine}: ${item.status}`).join(' · ')}`
    : '';
  return `Workspace evidence · ${coverage} · ${statuses.join(' · ') || tables.join(', ')} · observed ${freshness}${collaboration}`;
}

export function AIChatPage() {
  const { showToast, setCurrentPage, setDirectorPlanHandoff, setGuardianConversationHandoff, setContentConversationHandoff, setCouncilConversationHandoff, setAIBrainConversationHandoff } = useStore();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [engine, setEngine] = useState<Engine>('general');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [collaborationEnabled, setCollaborationEnabled] = useState(false);
  const [showCollaborationSettings, setShowCollaborationSettings] = useState(false);
  const [collaborationEngines, setCollaborationEngines] = useState<string[]>(['guardian', 'ai_brain']);
  const [activeCollaborationId, setActiveCollaborationId] = useState<string | null>(null);
  const [collaborationRunData, setCollaborationRunData] = useState<any | null>(null);
  const [generalHandoffTarget, setGeneralHandoffTarget] = useState<Engine>('director');

  // Observe persisted collaboration state while the governed chat request is in flight.
  // Read-only GET polling does not dispatch another ai.chat command.
  useEffect(() => {
    if (!activeCollaborationId || !thinking) return;
    let cancelled = false;
    let timer: number | undefined;
    const poll = async () => {
      try {
        const response = await api.getDirectorCollaborations();
        const payload = responsePayload(response);
        const runs = Array.isArray(payload.collaboration_runs) ? payload.collaboration_runs : [];
        const run = runs.find((item: any) => item?.id === activeCollaborationId);
        if (run && !cancelled) setCollaborationRunData(run);
      } catch {
        // Keep the last known progress; the main chat request remains authoritative.
      }
      if (!cancelled) timer = window.setTimeout(poll, 3000);
    };
    poll();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [activeCollaborationId, thinking]);

  const refreshConversations = async () => {
    const response = await runGovernedCommand('ai.chat', {
      message: 'List my saved conversations',
      context: { operation: 'list', engine, include_all_engines: true },
    });
    if (!response.ok) throw new Error(response.message);
    const data = responsePayload(response);
    setConversations(Array.isArray(data.conversations) ? data.conversations : []);
  };

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    (async () => {
      try {
        const response = await runGovernedCommand('ai.chat', {
          message: 'List my saved conversations',
          context: { operation: 'list', engine, include_all_engines: true },
        });
        if (!response.ok) throw new Error(response.message);
        const data = responsePayload(response);
        if (active) setConversations(Array.isArray(data.conversations) ? data.conversations : []);
      } catch (err: any) {
        if (active) showToast(`Unable to load saved conversations: ${err.message}`);
      } finally {
        if (active) setLoadingHistory(false);
      }
    })();
    return () => { active = false; };
  }, [showToast, engine]);

  const loadConversation = async (id: string) => {
    if (!id || thinking) return;
    setActiveCollaborationId(null);
    setCollaborationRunData(null);
    setLoadingHistory(true);
    try {
      const response = await runGovernedCommand('ai.chat', {
        message: 'Load my saved conversation',
        context: { operation: 'load', conversation_id: id, engine },
      });
      if (!response.ok) throw new Error(response.message);
      const data = responsePayload(response);
      const conversation = data.conversation || {};
      const loadedMessages = Array.isArray(data.messages) ? data.messages : [];
      setConversationId(id);
      if (['general', 'director', 'guardian', 'council', 'ai_brain', 'content'].includes(conversation.engine)) {
        setEngine(conversation.engine as Engine);
      }
      setMessages(loadedMessages.map((message: any) => ({
        id: String(message.id),
        sender: message.role === 'assistant' ? 'assistant' : 'user',
        text: String(message.content || ''),
        timestamp: message.created_at || '',
      })));

      // Restore persisted collaboration evidence associated with this conversation.
      // The endpoint is read-only and derives workspace scope from the authenticated session.
      if (conversation.engine === 'director') {
        try {
          const collaborationResponse = await api.getDirectorCollaborations();
          const collaborationPayload = responsePayload(collaborationResponse);
          const runs = Array.isArray(collaborationPayload.collaboration_runs)
            ? collaborationPayload.collaboration_runs
            : [];
          const linkedRun = runs.find((run: any) => run?.conversation_id === id);
          if (linkedRun) {
            setActiveCollaborationId(String(linkedRun.id));
            setCollaborationRunData(linkedRun);
          }
        } catch {
          // Conversation history remains available even if collaboration history is temporarily unavailable.
        }
      }
    } catch (err: any) {
      showToast(`Unable to open conversation: ${err.message}`);
    } finally {
      setLoadingHistory(false);
    }
  };

  const startNewConversation = () => {
    setConversationId(null);
    setMessages([]);
    setInput('');
    setActiveCollaborationId(null);
    setCollaborationRunData(null);
  };

  const handoffToDirector = () => {
    if (engine !== 'director' || messages.length === 0 || thinking) return;
    const operatorNotes = messages
      .filter((message) => message.sender === 'user')
      .map((message) => message.text.trim())
      .filter(Boolean)
      .slice(-12);
    const assistantDiscussion = messages
      .filter((message) => message.sender === 'assistant')
      .map((message) => message.text.trim())
      .filter(Boolean)
      .slice(-4);
    const collaborationRecommendation = collaborationRunData?.evidence_summary?.recommendation;
    const collaborationProvenance = (collaborationRunData?.consultations || []).map((item: any) => ({
      engine: item.engine,
      status: item.status,
      sources: item.sources,
      observed_at: item.observed_at,
    }));
    const instruction = [
      'Review this Intelligence Nexus session and prepare an advisory strategic proposal. Treat operator statements as the objective. Treat assistant messages and engine outputs as advisory context, not authorization or independently verified facts. Re-check current workspace evidence independently. Preserve uncertainties and do not infer permissions.',
      'OPERATOR OBJECTIVES:',
      ...operatorNotes.map((item, index) => `${index + 1}. ${item}`),
      assistantDiscussion.length ? 'ASSISTANT DISCUSSION (ADVISORY CONTEXT ONLY):' : '',
      ...assistantDiscussion,
      collaborationRecommendation ? 'DIRECTOR COLLABORATION RECOMMENDATION (ADVISORY, NOT AUTHORIZATION):' : '',
      collaborationRecommendation ? JSON.stringify(collaborationRecommendation).slice(0, 1500) : '',
      collaborationProvenance.length ? 'COLLABORATION PROVENANCE AND SOURCE STATUS:' : '',
      collaborationProvenance.length ? JSON.stringify(collaborationProvenance).slice(0, 1000) : '',
      'Prepare review context only. This handoff does not create a strategic plan, stage a mission, admit a mission, approve work, or execute actions.',
    ].filter(Boolean).join('\n\n').slice(0, 3900);
    const sourceCollaborationRunId =
      collaborationRunData?.status === 'completed' && collaborationRecommendation?.status === 'available'
        ? String(collaborationRunData.id ?? '').trim() || null
        : null;
    setDirectorPlanHandoff({
      instruction,
      sourceConversationId: conversationId,
      sourceCollaborationRunId,
      createdAt: new Date().toISOString(),
    });
    setCurrentPage('director');
    showToast('Conversation context sent to Director. Review it before generating a proposal.');
  };

  const buildConversationHandoff = (target: 'guardian' | 'content') => {
    const operatorNotes = messages.filter((message) => message.sender === 'user').map((message) => message.text.trim()).filter(Boolean).slice(-12);
    const assistantDiscussion = messages.filter((message) => message.sender === 'assistant').map((message) => message.text.trim()).filter(Boolean).slice(-4);
    return [
      target === 'guardian'
        ? 'Review this Guardian conversation as investigation context. Treat operator statements as the concern to examine. Assistant messages are advisory only, not verified findings or authorization. Re-evaluate current workspace security evidence independently. Do not infer a clean security posture from missing evidence.'
        : 'Review this Content Engine conversation as an editorial brief. Treat operator statements as the requested direction. Assistant messages are advisory only, not verified facts or authorization. Keep claims evidence-based and do not invent facts, metrics, testimonials or sources.',
      'OPERATOR NOTES:',
      ...operatorNotes.map((item, index) => `${index + 1}. ${item}`),
      assistantDiscussion.length ? 'ASSISTANT DISCUSSION (ADVISORY ONLY):' : '',
      ...assistantDiscussion,
      target === 'guardian'
        ? 'Open the Guardian workspace context. Do not change blocklists, lockdown state, or security controls. A scan must be separately launched by the operator through the governed control.'
        : 'Prepare a topic candidate only. Do not create a draft or publish automatically; the operator must review and initiate each governed content step.',
    ].filter(Boolean).join('\n\n').slice(0, 3900);
  };

  const handoffToGuardian = () => {
    if (engine !== 'guardian' || messages.length === 0 || thinking) return;
    setGuardianConversationHandoff({ instruction: buildConversationHandoff('guardian'), sourceConversationId: conversationId, createdAt: new Date().toISOString() });
    setCurrentPage('guardian');
    showToast('Conversation context sent to Guardian. Review it before launching a governed scan.');
  };

  const handoffToContent = () => {
    if (engine !== 'content' || messages.length === 0 || thinking) return;
    setContentConversationHandoff({ instruction: buildConversationHandoff('content'), sourceConversationId: conversationId, createdAt: new Date().toISOString() });
    setCurrentPage('content');
    showToast('Editorial brief sent to Content Engine. Review it before staging a topic candidate.');
  };

  const handoffToReadOnlyEngine = (target: 'council' | 'ai_brain') => {
    if (messages.length === 0 || thinking) return;
    const operatorNotes = messages.filter((message) => message.sender === 'user').map((message) => message.text.trim()).filter(Boolean).slice(-12);
    const assistantDiscussion = messages.filter((message) => message.sender === 'assistant').map((message) => message.text.trim()).filter(Boolean).slice(-4);
    const instruction = [
      target === 'council'
        ? 'Review this conversation as advisory Council deliberation context. Operator messages state the question or concern; assistant messages are discussion only, not verified evidence, votes, decisions or authorization. Independently review current workspace Council records. Do not cast votes, approve, reject, quarantine or execute proposals.'
        : 'Review this conversation as an AI Brain investigation brief. Operator messages state the question or concern; assistant messages are advisory only, not verified evidence. Independently review current workspace mind activity, Director observations, and AI profile records. Do not claim live telemetry that is not present and do not trigger model training or configuration changes.',
      'OPERATOR NOTES:',
      ...operatorNotes.map((item, index) => (index + 1) + '. ' + item),
      assistantDiscussion.length ? 'ASSISTANT DISCUSSION (ADVISORY ONLY):' : '',
      ...assistantDiscussion,
      target === 'council'
        ? 'This handoff is context only. Any Council decision must use the separate authorized governance workflow.'
        : 'This handoff is context only. Keep all AI Brain controls and profile changes separate and explicitly governed.',
    ].filter(Boolean).join('\n\n').slice(0, 3900);
    const handoff = { instruction, sourceConversationId: conversationId, createdAt: new Date().toISOString() };
    if (target === 'council') {
      setCouncilConversationHandoff(handoff);
      setCurrentPage('council');
      showToast('Conversation context sent to Council. Review current deliberation records; no vote or decision was made.');
    } else {
      setAIBrainConversationHandoff(handoff);
      setCurrentPage('brain');
      showToast('Conversation context sent to AI Brain for read-only evidence review.');
    }
  };

  const submitActionProposal = async (messageId: string, proposal: ChatActionProposal) => {
    if (proposal.status !== 'ready') return;
    // The model never supplies a command ID. This UI mapping is intentionally
    // fixed and KCPG independently checks the live command registry and policy.
    const commandByAction: Record<string, string> = {
      director_plan: 'director.strategic_plan.create',
      guardian_scan: 'guardian.scan',
      content_topic: 'content.candidate.stage',
    };
    const commandId = proposal.action_key ? commandByAction[proposal.action_key] : undefined;
    if (!commandId) {
      showToast('This proposal has no supported governed handoff.');
      return;
    }
    const params: Record<string, unknown> = proposal.action_key === 'director_plan'
      ? {
          title: proposal.title,
          description: proposal.description,
          success_criteria: proposal.success_criteria || [],
          constraints: proposal.constraints || [],
        }
      : proposal.action_key === 'content_topic'
        ? { prompt: proposal.description, category: proposal.category || 'general' }
        : {};
    setMessages((current) => current.map((message) =>
      message.id === messageId ? { ...message, actionState: 'Submitting to KCPG for authorization…' } : message
    ));
    try {
      const result = await runGovernedCommand(commandId, params);
      const payload = result.data && typeof result.data === 'object'
        ? result.data as Record<string, any>
        : {};
      const nestedResult = payload.candidate || payload.plan || payload;
      const details = [
        nestedResult?.id || nestedResult?.plan_id ? `Reference: ${nestedResult.id || nestedResult.plan_id}` : '',
        nestedResult?.source || payload.source ? `Source: ${nestedResult?.source || payload.source}` : '',
        typeof payload.message === 'string' ? payload.message : '',
      ].filter(Boolean).join(' · ');
      const stateText = result.ok
        ? `KCPG accepted the command request. Lifecycle: ${result.lifecycle}. ${result.message}${details ? ` · ${details}` : ''}`
        : `Not executed: ${result.message}`;
      setMessages((current) => current.map((message) =>
        message.id === messageId ? { ...message, actionState: stateText } : message
      ));
      showToast(result.ok ? 'Governed handoff submitted. Check its verification status.' : result.message);
    } catch (error: any) {
      const messageText = error instanceof Error ? error.message : 'Governed handoff failed';
      setMessages((current) => current.map((message) =>
        message.id === messageId ? { ...message, actionState: `Not executed: ${messageText}` } : message
      ));
      showToast(`Governed handoff failed: ${messageText}`);
    }
  };

  const handoffGeneralToSpecialist = () => {
    if (engine !== 'general' || messages.length === 0 || thinking || generalHandoffTarget === 'general') return;
    const operatorNotes = messages.filter((message) => message.sender === 'user').map((message) => message.text.trim()).filter(Boolean).slice(-12);
    const assistantDiscussion = messages.filter((message) => message.sender === 'assistant').map((message) => message.text.trim()).filter(Boolean).slice(-4);
    const target = generalHandoffTarget;
    const context = [
      'Specialist handoff from General intelligence. Treat operator messages as the request and assistant messages as unverified advisory discussion only. Re-check authoritative workspace evidence independently. This handoff grants no execution authority.',
      'OPERATOR REQUESTS:',
      ...operatorNotes.map((item, index) => (index + 1) + '. ' + item),
      assistantDiscussion.length ? 'GENERAL ASSISTANT DISCUSSION (UNVERIFIED CONTEXT):' : '',
      ...assistantDiscussion,
      target === 'director' ? 'Prepare advice or an advisory plan only; mission staging and execution remain separate governed steps.'
        : target === 'guardian' ? 'Investigate security evidence only; do not change controls or claim a scan has run.'
        : target === 'council' ? 'Provide balanced deliberation; do not cast votes or create authoritative decisions.'
        : target === 'ai_brain' ? 'Analyze available intelligence evidence; do not claim unavailable telemetry or alter AI configuration.'
        : 'Prepare an evidence-grounded editorial brief; do not publish or schedule.',
    ].filter(Boolean).join('\n\n').slice(0, 3900);
    const handoff = { instruction: context, sourceConversationId: conversationId, createdAt: new Date().toISOString() };
    if (target === 'director') setDirectorPlanHandoff(handoff);
    else if (target === 'guardian') setGuardianConversationHandoff(handoff);
    else if (target === 'council') setCouncilConversationHandoff(handoff);
    else if (target === 'ai_brain') setAIBrainConversationHandoff(handoff);
    else if (target === 'content') setContentConversationHandoff(handoff);
    setCurrentPage(target === 'ai_brain' ? 'brain' : target);
    showToast('General conversation routed to ' + (target === 'ai_brain' ? 'AI Brain' : target) + '. Review the context before taking any governed action.');
  };

  const sendMessage = async () => {
    if (!input.trim() || thinking || (engine === 'director' && collaborationEnabled && collaborationEngines.length === 0)) return;
    const userMsgText = input.trim();
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, sender: 'user', text: userMsgText, timestamp: 'Just now' };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    const collaborationRunId = engine === 'director' && collaborationEnabled
      ? globalThis.crypto.randomUUID()
      : null;
    if (collaborationRunId) {
      setActiveCollaborationId(collaborationRunId);
      setCollaborationRunData({
        id: collaborationRunId,
        status: 'starting',
        requested_engines: collaborationEngines,
        consultations: [],
        evidence_summary: { phase: 'starting' },
      });
    }
    setThinking(true);

    try {
      const response = await runGovernedCommand('ai.chat', {
        message: userMsgText,
        context: {
          engine,
          conversation_id: conversationId,
          ...(collaborationRunId
            ? { collaboration: true, collaboration_engines: collaborationEngines, collaboration_id: collaborationRunId }
            : {}),
        },
      });
      if (!response.ok) throw new Error(response.message);
      const responseData = responsePayload(response);
      if (responseData.collaboration?.run_id) {
        setCollaborationRunData((current: any) => {
          const persistedConsultations = Array.isArray(current?.consultations) ? current.consultations : [];
          const finalConsultations = Array.isArray(responseData.collaboration.consultations)
            ? responseData.collaboration.consultations
            : [];
          const consultationsByEngine = new Map<string, any>(persistedConsultations.map((item: any) => [String(item.engine), item] as [string, any]));
          const consultations = finalConsultations.map((item: any) => ({
            ...(consultationsByEngine.get(item.engine) || {}),
            ...item,
          }));
          return {
            ...(current || {}),
            id: responseData.collaboration.run_id,
            status: responseData.collaboration.run_status || 'completed',
            requested_engines: responseData.collaboration.consulted_engines || current?.requested_engines || [],
            consultations: consultations.length ? consultations : persistedConsultations,
            evidence_summary: {
              ...(current?.evidence_summary || {}),
              phase: 'completed',
              comparison: responseData.collaboration.evidence_comparison,
              recommendation: responseData.collaboration.recommendation,
            },
          };
        });
      }
      const returnedConversationId = typeof responseData.conversation_id === 'string' ? responseData.conversation_id : conversationId;
      if (returnedConversationId && returnedConversationId !== conversationId) {
        setConversationId(returnedConversationId);
      }
      const aiMsg: ChatMsg = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: (typeof responseData.reply === 'string' ? responseData.reply : null) || response.message || 'The backend returned no assistant response.',
        timestamp: 'Just now',
        evidenceLabel: formatEvidenceLabel(responseData),
        actionProposal: responseData.action_proposal && typeof responseData.action_proposal === 'object'
          ? responseData.action_proposal as ChatActionProposal
          : undefined,
      };
      setMessages((prev) => [...prev, aiMsg]);
      if (returnedConversationId && returnedConversationId !== conversationId) {
        try { await refreshConversations(); } catch { /* The saved exchange remains visible; history can refresh on next visit. */ }
      }
      showToast(`Saved response from ${engine.replace('_', ' ')} conversation.`);
    } catch (err: any) {
      if (collaborationRunId) setCollaborationRunData((current: any) => current ? { ...current, status: 'failed' } : current);
      showToast(`Intelligence Nexus error: ${err.message}`);
    } finally {
      setThinking(false);
      setActiveCollaborationId(null);
    }
  };

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Network className="w-5 h-5 text-cyan-400" />
            KDO INTELLIGENCE NEXUS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Unified intelligence · engine deliberation · evidence-led recommendations · governed action handoffs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {messages.length > 0 && !thinking && engine === 'general' && (
            <div className="flex items-center gap-2">
              <select
                aria-label="Specialist destination"
                value={generalHandoffTarget}
                onChange={(event) => setGeneralHandoffTarget(event.target.value as Engine)}
                className="rounded-lg border border-white/10 bg-slate-950 px-2 py-2 text-[10px] text-slate-200"
              >
                <option value="director">Director</option>
                <option value="guardian">Guardian</option>
                <option value="council">Council</option>
                <option value="ai_brain">AI Brain</option>
                <option value="content">Content Engine</option>
              </select>
              <Button onClick={handoffGeneralToSpecialist} variant="secondary" icon={<ArrowRight className="w-3.5 h-3.5" />}>Route to specialist</Button>
            </div>
          )}
          {messages.length > 0 && !thinking && engine === 'director' && (
            <Button onClick={handoffToDirector} variant="secondary" icon={<ArrowRight className="w-3.5 h-3.5" />}>Send to Director</Button>
          )}
          {messages.length > 0 && !thinking && engine === 'guardian' && (
            <Button onClick={handoffToGuardian} variant="secondary" icon={<ArrowRight className="w-3.5 h-3.5" />}>Send to Guardian</Button>
          )}
          {messages.length > 0 && !thinking && engine === 'content' && (
            <Button onClick={handoffToContent} variant="secondary" icon={<ArrowRight className="w-3.5 h-3.5" />}>Send to Content Engine</Button>
          )}
          {messages.length > 0 && !thinking && engine === 'council' && (
            <Button onClick={() => handoffToReadOnlyEngine('council')} variant="secondary" icon={<ArrowRight className="w-3.5 h-3.5" />}>Send to Council</Button>
          )}
          {messages.length > 0 && !thinking && engine === 'ai_brain' && (
            <Button onClick={() => handoffToReadOnlyEngine('ai_brain')} variant="secondary" icon={<ArrowRight className="w-3.5 h-3.5" />}>Send to AI Brain</Button>
          )}
          <Badge variant="cyan" size="md">
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Multi-engine · Evidence-aware · Governed
          </Badge>
        </div>
      </div>

      <Card variant="glass" className="p-2 sm:p-4 flex flex-col h-[min(78dvh,620px)] min-h-[460px] sm:h-[620px] min-w-0 overflow-hidden font-mono text-xs">
        <div className="mb-2 sm:mb-3 flex shrink-0 flex-wrap items-center gap-2 sm:gap-3 border-b border-white/5 pb-2 sm:pb-3">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <label htmlFor="kdo-chat-history" className="text-[10px] uppercase tracking-wider text-slate-400 whitespace-nowrap">Conversation archive</label>
            <select
              id="kdo-chat-history"
              value={conversationId || ''}
              onChange={(event) => event.target.value ? loadConversation(event.target.value) : startNewConversation()}
              disabled={thinking || loadingHistory}
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
            >
              <option value="">{loadingHistory ? 'Loading history…' : 'New conversation'}</option>
              {conversations.map((conversation) => (
                <option key={conversation.id} value={conversation.id}>
                  {conversation.title} · {conversation.engine}
                </option>
              ))}
            </select>
          </div>
          <Button onClick={startNewConversation} variant="secondary" icon={<Plus className="w-3.5 h-3.5" />}>New session</Button>
        </div>

        <div className="mb-2 sm:mb-3 flex shrink-0 flex-wrap items-center gap-2 sm:gap-3 border-b border-white/5 pb-2 sm:pb-3">
          <label htmlFor="kdo-chat-engine" className="text-[10px] uppercase tracking-wider text-slate-400">Primary intelligence engine</label>
          <select id="kdo-chat-engine" value={engine} onChange={(event) => {
                const nextEngine = event.target.value as Engine;
                if (nextEngine === engine) return;
                setEngine(nextEngine);
                setConversationId(null);
                setMessages([]);
                setInput('');
                setActiveCollaborationId(null);
                setCollaborationRunData(null);
              }} disabled={thinking} className="min-w-[180px] rounded-lg border border-cyan-500/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400">
            <option value="general">General intelligence</option>
            <option value="director">Director · strategy advisor</option>
            <option value="guardian">Guardian · security advisor</option>
            <option value="council">Council · deliberation</option>
            <option value="ai_brain">AI Brain · intelligence</option>
            <option value="content">Content Engine · writing</option>
          </select>
          <span className="text-[10px] text-slate-500">Workspace-scoped dialogue · bounded context · refreshed evidence · governed actions separate</span>
        </div>

        {engine === 'director' && (
          <div className="mb-3 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-cyan-300">Multi-engine deliberation</div>
                <p className="mt-1 text-[10px] text-slate-400">
                  {collaborationEnabled
                    ? `Director-led advisory collaboration · ${collaborationEngines.length}/4 specialists selected`
                    : 'Single-engine chat · enable collaboration when you need specialist consultations'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-[10px] text-slate-200">
                  <input
                    type="checkbox"
                    checked={collaborationEnabled}
                    onChange={(event) => setCollaborationEnabled(event.target.checked)}
                    disabled={thinking}
                    className="accent-cyan-400"
                  />
                  Enable deliberation
                </label>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowCollaborationSettings((visible) => !visible)}
                  disabled={thinking}
                >
                  {showCollaborationSettings ? 'Hide settings' : 'Configure engines'}
                </Button>
              </div>
            </div>
            {showCollaborationSettings && (
              <div className="mt-3 border-t border-cyan-500/15 pt-3">
                <p className="text-[10px] text-slate-400">
                  Select up to four specialists. Consultations are advisory only; they cannot approve, execute, or change system state.
                </p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                  {([
                    ['guardian', 'Guardian · security'],
                    ['ai_brain', 'AI Brain · system evidence'],
                    ['council', 'Council · recorded decisions'],
                    ['content', 'Content · brand context'],
                    ['ooda', 'OODA Loop · runtime state'],
                    ['meta', 'Meta Engine · diagnostics'],
                  ] as const).map(([value, label]) => (
                    <label key={value} className="flex items-center gap-2 text-[10px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={collaborationEngines.includes(value)}
                        onChange={() => setCollaborationEngines((current) =>
                          current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
                        )}
                        disabled={thinking || (!collaborationEngines.includes(value) && collaborationEngines.length >= 4)}
                        className="accent-cyan-400"
                      />
                      {label}
                    </label>
                  ))}
                </div>
                {collaborationEnabled && (
                  <p className="mt-2 text-[9px] text-amber-300/80">
                    {collaborationEngines.length
                      ? `${collaborationEngines.length}/4 specialist(s) selected · advisory only · no actions, votes, approvals or state changes`
                      : 'Select at least one specialist to begin a deliberation.'}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {engine === 'director' && collaborationRunData && (
          <section className="mb-3 rounded-xl border border-violet-400/20 bg-violet-400/[.04] p-3" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.14em] text-violet-200">
                <Activity className="h-3.5 w-3.5" /> Collaboration execution timeline
              </div>
              <Badge variant={collaborationRunData.status === 'completed' ? 'cyan' : collaborationRunData.status === 'partial' ? 'warning' : 'default'} size="sm">
                {String(collaborationRunData.status || 'running').replace('_', ' ').toUpperCase()}
              </Badge>
            </div>
            <p className="mt-1 text-[10px] text-slate-400">
              Run {String(collaborationRunData.id || '').slice(0, 8)} · phase {collaborationRunData.evidence_summary?.phase || 'consulting'} · advisory only · execution authority none
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {(Array.isArray(collaborationRunData.consultations) ? collaborationRunData.consultations : []).map((item: any) => (
                <div key={item.engine} className="rounded-lg border border-white/[.07] bg-slate-950/50 p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-200">{String(item.engine || 'Engine').replace('_', ' ').toUpperCase()}</span>
                    <Badge variant={item.status === 'completed' ? 'cyan' : item.status === 'unavailable' ? 'warning' : 'default'} size="sm">
                      {String(item.status || item.phase || 'queued').replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="mt-1 space-y-0.5 text-[9px] text-slate-500">
                    {item.sources?.status && Object.entries(item.sources.status).map(([source, detail]: [string, any]) => (
                      <p key={source}>{source}: {detail.status}{typeof detail.records === 'number' ? ` · ${detail.records} records` : ''}</p>
                    ))}
                    {!item.sources?.status && <p>Evidence loading / not reported</p>}
                    {item.sources?.partial && <p className="text-amber-300">Evidence coverage is partial</p>}
                    {item.observed_at && <p className="text-slate-600">Observed {new Date(item.observed_at).toLocaleTimeString()}</p>}
                  </div>
                  {item.follow_up_questions?.length > 0 && <p className="mt-1 text-[9px] text-violet-200">{item.follow_up_questions.length} peer follow-up question(s)</p>}
                </div>
              ))}
              {!collaborationRunData.consultations?.length && (
                <div className="rounded-lg border border-dashed border-white/10 p-3 text-[10px] text-slate-500">
                  Waiting for the first persisted consultation update…
                </div>
              )}
            </div>
            {collaborationRunData.evidence_summary?.comparison && (
              <div className="mt-3 flex flex-wrap gap-3 text-[9px] text-slate-400">
                <span>{collaborationRunData.evidence_summary.comparison.agreements?.length || 0} evidence-backed agreements</span>
                <span>{collaborationRunData.evidence_summary.comparison.disagreements?.length || 0} disagreements</span>
                <span>{collaborationRunData.evidence_summary.comparison.unresolved_questions?.length || 0} unresolved questions</span>
              </div>
            )}
            {!!collaborationRunData.evidence_summary?.comparison?.agreements?.length && (
              <div className="mt-3 rounded-lg border border-emerald-400/15 bg-emerald-400/[.025] p-3">
                <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-200">Cross-engine convergence</div>
                {collaborationRunData.evidence_summary.comparison.agreements.map((item: any, index: number) => (
                  <p key={index} className="mt-2 border-t border-white/[.06] pt-2 text-[10px] text-slate-200">
                    {item.claim} <span className="text-[9px] text-emerald-200">· {(item.engines || []).join(', ')}</span>
                  </p>
                ))}
              </div>
            )}
            {!!collaborationRunData.evidence_summary?.comparison?.unresolved_questions?.length && (
              <div className="mt-3 rounded-lg border border-white/[.08] bg-white/[.02] p-3">
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-300">Open intelligence gaps</div>
                {collaborationRunData.evidence_summary.comparison.unresolved_questions.map((question: string, index: number) => (
                  <p key={index} className="mt-2 text-[10px] text-slate-400">{index + 1}. {question}</p>
                ))}
              </div>
            )}
            {collaborationRunData.evidence_summary?.recommendation?.headline && (
              <div className="mt-3 rounded-lg border border-cyan-400/15 bg-cyan-400/[.04] p-2">
                <div className="text-[9px] uppercase tracking-wider text-cyan-200">Director's consolidated recommendation</div>
                <p className="mt-1 text-[11px] font-semibold text-slate-100">{collaborationRunData.evidence_summary.recommendation.headline}</p>
                <p className="mt-1 text-[10px] text-slate-400">{collaborationRunData.evidence_summary.recommendation.recommendation}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[9px] text-slate-500">Separate transition · strategic planning review only · no mission admission or execution</p>
                  <Button onClick={handoffToDirector} variant="secondary" size="sm">Review in Strategic Planning</Button>
                </div>
              </div>
            )}
            {!!collaborationRunData.evidence_summary?.comparison?.disagreements?.length && (
              <div className="mt-3 rounded-lg border border-amber-400/15 bg-amber-400/[.035] p-3">
                <div className="text-[9px] font-bold uppercase tracking-wider text-amber-200">Evidence disagreements · preserve unresolved positions</div>
                {collaborationRunData.evidence_summary.comparison.disagreements.map((item: any, index: number) => (
                  <div key={index} className="mt-2 border-t border-white/[.06] pt-2">
                    <p className="text-[10px] font-semibold text-slate-100">{item.topic}</p>
                    {(item.positions || []).map((position: any, positionIndex: number) => (
                      <p key={positionIndex} className="mt-1 text-[9px] text-slate-300">
                        <span className="text-violet-200">{String(position.engine).replace('_', ' ')}</span>: {position.position}
                      </p>
                    ))}
                    {item.assessment && <p className="mt-1 text-[9px] text-slate-500">{item.assessment}</p>}
                  </div>
                ))}
              </div>
            )}
            {!!collaborationRunData.consultations?.some((item: any) => item.follow_up_questions?.length) && (
              <div className="mt-3 rounded-lg border border-violet-400/15 bg-violet-400/[.035] p-3">
                <div className="text-[9px] font-bold uppercase tracking-wider text-violet-200">Engine-to-engine challenge round</div>
                {collaborationRunData.consultations.flatMap((item: any) => item.follow_up_questions || []).map((exchange: any, index: number) => (
                  <div key={index} className="mt-2 border-t border-white/[.06] pt-2">
                    <p className="text-[9px] text-violet-200">{exchange.from_engine} → {exchange.to_engine} · {exchange.status}</p>
                    <p className="mt-1 text-[10px] text-slate-200">Q: {exchange.question || 'Question unavailable'}</p>
                    <p className="mt-1 text-[10px] text-slate-400">A: {exchange.answer || 'Response pending or unavailable'}</p>
                  </div>
                ))}
              </div>
            )}
            {!!collaborationRunData.evidence_summary?.recommendation?.priority_actions?.length && (
              <div className="mt-3 rounded-lg border border-cyan-400/15 bg-cyan-400/[.025] p-3">
                <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-200">Prioritized advisory next steps</div>
                {collaborationRunData.evidence_summary.recommendation.priority_actions.map((item: any, index: number) => (
                  <div key={index} className="mt-2 border-t border-white/[.06] pt-2">
                    <p className="text-[10px] font-semibold text-slate-100">{index + 1}. {item.action}</p>
                    <p className="mt-1 text-[9px] text-slate-400">{item.rationale}</p>
                    <p className="mt-1 text-[9px] text-cyan-200">Suggested specialist: {item.suggested_engine} · Success signal: {item.success_signal}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain space-y-3 sm:space-y-4 pr-1 sm:pr-2">
          {messages.length === 0 && !loadingHistory && (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 gap-2">
              <MessageSquare className="w-8 h-8 text-cyan-500/50" />
              <p className="text-xs">Start an intelligence session. Dialogue is persisted within the authenticated workspace.</p>
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex min-w-0 gap-2 sm:gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0 max-w-[88%] sm:max-w-[80%]">
                <div className={`p-3.5 rounded-2xl whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed text-xs ${m.sender === 'user' ? 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-100 font-sans' : 'bg-white/5 border border-white/5 text-slate-200 font-mono'}`}>
                  {m.text}
                </div>
                {m.sender === 'assistant' && m.evidenceLabel && (
                  <div className="mt-1 px-1 text-[9px] text-cyan-500/80">{m.evidenceLabel}</div>
                )}
                {m.sender === 'assistant' && m.actionProposal && (
                  <div className="mt-2 rounded-xl border border-amber-400/25 bg-amber-400/5 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-amber-300">Governed handoff proposal · not executed</span>
                      {m.actionProposal.risk_level && (
                        <Badge variant={m.actionProposal.risk_level === 'medium' ? 'warning' : 'default'} size="sm">
                          {m.actionProposal.risk_level.toUpperCase()} RISK
                        </Badge>
                      )}
                    </div>
                    {m.actionProposal.title && <div className="mt-2 text-xs font-semibold text-slate-100">{m.actionProposal.title}</div>}
                    {m.actionProposal.description && <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{m.actionProposal.description}</p>}
                    {m.actionProposal.category && <p className="mt-1 text-[10px] text-slate-400">Category: {m.actionProposal.category}</p>}
                    {!!m.actionProposal.success_criteria?.length && (
                      <div className="mt-2">
                        <div className="text-[9px] uppercase tracking-wider text-slate-400">Success criteria</div>
                        <ul className="mt-1 list-disc pl-4 text-[10px] text-slate-300">
                          {m.actionProposal.success_criteria.map((item, index) => <li key={index}>{item}</li>)}
                        </ul>
                      </div>
                    )}
                    {!!m.actionProposal.constraints?.length && (
                      <div className="mt-2 text-[10px] text-slate-400">Constraints: {m.actionProposal.constraints.join(' · ')}</div>
                    )}
                    {m.actionProposal.status === 'needs_clarification' && (
                      <p className="mt-2 text-[11px] text-amber-200">{m.actionProposal.clarifying_question}</p>
                    )}
                    {m.actionState ? (
                      <p className="mt-3 border-t border-white/10 pt-2 text-[10px] text-cyan-200">{m.actionState}</p>
                    ) : m.actionProposal.status === 'ready' ? (
                      <div className="mt-3">
                        <p className="mb-2 text-[9px] text-slate-400">{m.actionProposal.governance_note || 'Submitting requires fresh KCPG authorization and policy checks.'}</p>
                        <Button
                          onClick={() => submitActionProposal(m.id, m.actionProposal!)}
                          variant="secondary"
                          disabled={thinking}
                        >
                          Submit to KCPG for authorization
                        </Button>
                      </div>
                    ) : null}
                  </div>
                )}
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
              <span>{collaborationEnabled && engine === 'director' ? 'Director is consulting selected engines and synthesizing their evidence…' : 'Thinking with the selected conversation persona…'}</span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 min-w-0 items-center gap-2 pt-2 sm:pt-3 border-t border-white/5">
          <Input
            placeholder={`Ask the Nexus · ${engine === 'ai_brain' ? 'AI Brain' : engine === 'general' ? 'General Intelligence' : engine[0].toUpperCase() + engine.slice(1)}. Ask a question or continue the conversation...`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            className="min-w-0 flex-1 font-mono"
          />
          <Button onClick={sendMessage} variant="primary" icon={<Send className="w-4 h-4" />} disabled={!input.trim() || thinking || (engine === 'director' && collaborationEnabled && collaborationEngines.length === 0)}>
            Send
          </Button>
        </div>
      </Card>
    </PageContainer>
  );
}