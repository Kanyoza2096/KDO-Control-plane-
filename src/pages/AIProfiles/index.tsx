import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { UserCheck, Plus, X } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';

export function AIProfilesPage() {
  const { showToast, workspaceId } = useStore();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('assistant');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [baseModel, setBaseModel] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast('Profile name is required');
      return;
    }
    if (!workspaceId) {
      showToast('No workspace selected — cannot create AI profile');
      return;
    }
    setBusy(true);
    try {
      const result = await runGovernedCommand('ai_profile.create', {
        name: trimmed,
        role: role.trim() || 'assistant',
        system_prompt: systemPrompt.trim() || undefined,
        base_model: baseModel.trim() || undefined,
        workspace_id: workspaceId,
      });
      if (!result.ok) throw new Error(result.message);
      showToast(`AI profile created: ${trimmed}`);
      setName('');
      setSystemPrompt('');
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['ai-profiles', 'live'] });
      await queryClient.invalidateQueries({ queryKey: ['persona', 'live'] });
    } catch (err: any) {
      showToast(`FAILED create AI profile: ${err?.message || 'backend error'}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer>
      <LiveResourceList
        queryKey={['ai-profiles', 'live']}
        fetcher={() => api.getAIProfiles()}
        listKeys={['ai_profiles', 'profiles', 'personas', 'items', 'data']}
        title="Backend AI profiles"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <UserCheck className="w-5 h-5 text-cyan-400" />
            AI AGENT PERSONAS & PROFILES
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Creates write to POST /workspaces/&#123;id&#125;/ai-profiles
          </p>
        </div>

        <Button onClick={() => setOpen((v) => !v)} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Create Persona
        </Button>
      </div>

      {open && (
        <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <span className="text-slate-200 font-bold">Create AI profile (real backend)</span>
            <button type="button" onClick={() => setOpen(false)} className="text-slate-500 hover:text-white" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>
          <label className="block text-slate-400">
            Name *
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
              placeholder="Support agent"
            />
          </label>
          <label className="block text-slate-400">
            Role
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
              placeholder="assistant"
            />
          </label>
          <label className="block text-slate-400">
            Base model
            <input
              value={baseModel}
              onChange={(e) => setBaseModel(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
              placeholder="optional"
            />
          </label>
          <label className="block text-slate-400">
            System prompt
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="mt-1 h-24 w-full resize-none rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
              placeholder="You are a helpful brand-aligned agent…"
            />
          </label>
          <Button onClick={() => void handleCreate()} variant="primary" disabled={busy} className="w-full">
            {busy ? 'Creating…' : 'Create profile on backend'}
          </Button>
        </Card>
      )}
    </PageContainer>
  );
}
