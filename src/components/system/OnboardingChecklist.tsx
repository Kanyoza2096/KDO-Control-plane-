import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, ListChecks } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

type Step = {
  id: string;
  label: string;
  detail: string;
  done: boolean | null; // null = still checking
};

/**
 * Product onboarding: real backend probes, not decorative checkmarks.
 */
export function OnboardingChecklist() {
  const workspaceId = useStore((s) => s.workspaceId);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const [steps, setSteps] = useState<Step[]>([
    { id: 'workspace', label: 'Workspace selected', detail: 'Session has X-Workspace-ID', done: null },
    { id: 'brand', label: 'At least one brand', detail: 'POST /workspaces/{id}/brands', done: null },
    { id: 'knowledge', label: 'Knowledge indexed', detail: 'POST /knowledge', done: null },
    { id: 'profile', label: 'AI profile', detail: 'POST /workspaces/{id}/ai-profiles', done: null },
    { id: 'channel', label: 'Social channel linked', detail: 'GET social-accounts', done: null },
    { id: 'post', label: 'Post queued or listed', detail: 'GET /posts', done: null },
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: Step[] = [
        {
          id: 'workspace',
          label: 'Workspace selected',
          detail: workspaceId || 'none',
          done: Boolean(workspaceId),
        },
      ];

      const safeList = (data: any, keys: string[]) => {
        if (!data) return [];
        if (Array.isArray(data)) return data;
        for (const k of keys) {
          if (Array.isArray(data[k])) return data[k];
          if (data.data && Array.isArray(data.data[k])) return data.data[k];
        }
        if (Array.isArray(data.data)) return data.data;
        return [];
      };

      try {
        const brands = workspaceId ? await api.getBrands() : null;
        next.push({
          id: 'brand',
          label: 'At least one brand',
          detail: 'Brands API',
          done: safeList(brands, ['brands', 'items', 'data']).length > 0,
        });
      } catch {
        next.push({ id: 'brand', label: 'At least one brand', detail: 'Brands API failed', done: false });
      }

      try {
        const knowledge = await api.getKnowledge();
        next.push({
          id: 'knowledge',
          label: 'Knowledge indexed',
          detail: 'Knowledge API',
          done: safeList(knowledge, ['documents', 'knowledge', 'items', 'data']).length > 0,
        });
      } catch {
        next.push({ id: 'knowledge', label: 'Knowledge indexed', detail: 'Knowledge API failed', done: false });
      }

      try {
        const profiles = workspaceId ? await api.getAIProfiles() : null;
        next.push({
          id: 'profile',
          label: 'AI profile',
          detail: 'AI profiles API',
          done: safeList(profiles, ['ai_profiles', 'profiles', 'items', 'data']).length > 0,
        });
      } catch {
        next.push({ id: 'profile', label: 'AI profile', detail: 'Profiles API failed', done: false });
      }

      try {
        const accounts = workspaceId ? await api.getSocialAccounts() : null;
        next.push({
          id: 'channel',
          label: 'Social channel linked',
          detail: 'Social accounts API',
          done: safeList(accounts, ['social_accounts', 'accounts', 'items', 'data']).length > 0,
        });
      } catch {
        next.push({ id: 'channel', label: 'Social channel linked', detail: 'Accounts API failed', done: false });
      }

      try {
        const posts = await api.getPosts();
        next.push({
          id: 'post',
          label: 'Post queued or listed',
          detail: 'Posts API',
          done: safeList(posts, ['posts', 'items', 'data']).length > 0,
        });
      } catch {
        next.push({ id: 'post', label: 'Post queued or listed', detail: 'Posts API failed', done: false });
      }

      if (!cancelled) setSteps(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  const doneCount = steps.filter((s) => s.done === true).length;
  const total = steps.length;

  const go = (id: string) => {
    const map: Record<string, string> = {
      brand: 'brands',
      knowledge: 'knowledge-base',
      profile: 'ai-profiles',
      channel: 'api-manager',
      post: 'posts',
      workspace: 'dashboard',
    };
    const page = map[id];
    if (page && setCurrentPage) setCurrentPage(page);
  };

  return (
    <div className="cc-panel">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-cyan-400" />
          <div>
            <div className="cc-panel-kicker">PRODUCT SETUP</div>
            <div className="cc-panel-title text-sm">Onboarding checklist</div>
          </div>
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          {doneCount}/{total} complete
        </span>
      </div>
      <ul className="space-y-2">
        {steps.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => go(s.id)}
              className={cn(
                'flex w-full items-start gap-2 rounded-lg border border-white/5 bg-black/20 px-3 py-2 text-left hover:border-cyan-400/20',
              )}
            >
              {s.done === true ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
              )}
              <span className="min-w-0">
                <span className="block text-xs text-slate-200">{s.label}</span>
                <span className="block text-[10px] text-slate-600 font-mono">{s.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
