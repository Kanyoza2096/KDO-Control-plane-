import { useEffect, useMemo, useRef, useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import {
  Activity, ArrowRight, BadgeCheck, Building2, CheckCircle2, CircleAlert,
  CreditCard, FileClock, FileKey2, FlaskConical, LifeBuoy, LockKeyhole,
  MailPlus, RefreshCw, ShieldCheck, Users, Workflow, Zap, ChevronLeft, ChevronRight, Filter,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

type CapabilityKey = 'organization' | 'billing' | 'support' | 'team' | 'privacy' | 'activity' | 'preview';
type Capability = { key: CapabilityKey; title: string; eyebrow: string; description: string; icon: typeof Building2; contract: string; boundary: string; next: string[] };
const CAPABILITIES: Capability[] = [
  { key: 'organization', title: 'Account & Organization', eyebrow: 'IDENTITY · TENANCY', description: 'Customer identity, organization profile, workspace lifecycle, and verified membership context.', icon: Building2, contract: 'Customer organization read/write API and tenant lifecycle commands are not yet verified in this frontend.', boundary: 'Organization creation and profile changes are staged locally only. No tenant or server record is created.', next: ['Define individual and organization account model', 'Bind authorized workspace-scoped APIs', 'Verify tenant isolation and lifecycle transitions'] },
  { key: 'billing', title: 'Plans & Billing', eyebrow: 'COMMERCIAL · ENTITLEMENTS', description: 'Plans, subscriptions, usage limits, invoices, payment methods, and billing history.', icon: CreditCard, contract: 'Subscription, entitlement, invoice, and payment-provider contracts are not yet verified here.', boundary: 'No charges, subscription changes, invoices, or payment records are simulated or submitted.', next: ['Define plans and entitlement policy', 'Integrate subscription and invoice APIs', 'Verify payment reconciliation and idempotency'] },
  { key: 'support', title: 'Support & Escalations', eyebrow: 'CUSTOMER CARE · SLA', description: 'Persistent support cases, customer replies, case status visibility, and escalation requests.', icon: LifeBuoy, contract: 'Case intake, case listing, replies, and escalation requests are bound to authenticated customer endpoints; agent-side status management and notifications remain separate.', boundary: 'Customer messages and escalation requests are persisted only when the API confirms storage. Escalation does not automatically change priority or notify an agent.', next: ['Apply the Phase 50 support lifecycle migration', 'Verify authenticated staging requests and workspace isolation', 'Connect support-agent review, SLA timers, and notifications'] },
  { key: 'team', title: 'Profile, Team & Roles', eyebrow: 'IDENTITY · ACCESS', description: 'Profile management, invitations, membership status, role assignments, and access boundaries.', icon: Users, contract: 'Profile mutation, invitations, and customer role-management APIs are not yet verified here.', boundary: 'Invitation and role changes remain draft-only. Client-side role selection is not authorization.', next: ['Define supported roles and least-privilege matrix', 'Bind invitation and membership APIs', 'Enforce role checks on the server'] },
  { key: 'privacy', title: 'Privacy & Data Requests', eyebrow: 'PRIVACY · DATA RIGHTS', description: 'Privacy request intake, export preparation, deletion review, and request status tracking.', icon: FileKey2, contract: 'Export/deletion orchestration, policy, and request-status APIs are not yet verified here.', boundary: 'No export is generated and no data is deleted by this frontend. Requests are not submitted.', next: ['Approve retention and deletion policy', 'Implement authenticated export/deletion jobs', 'Add verification, audit, and idempotent retries'] },
  { key: 'activity', title: 'Activity History', eyebrow: 'TRANSPARENCY · AUDIT', description: 'A customer-safe, tenant-scoped timeline of events the customer is allowed to see.', icon: Activity, contract: 'The authenticated activity endpoint supports tenant-scoped category/event filters, date ranges, bounded pagination, and server-side allow-list redaction. Apply the Phase 51 migration before live use.', boundary: 'Only persisted allow-listed activity events are shown. Support message bodies, email addresses, raw audit metadata, and unverified usage events are not exposed.', next: ['Apply the reviewed Phase 51 activity-history migration', 'Verify authenticated staging requests and cross-workspace denial', 'Connect trusted usage and billing event producers when available'] },
  { key: 'preview', title: 'Workflow Preview Lab', eyebrow: 'SAFE TESTING · NO SIDE EFFECTS', description: 'Inspect workflow inputs and validate a preview payload without invoking production actions.', icon: FlaskConical, contract: 'This page provides a local-only payload validator; no backend preview execution API is assumed.', boundary: 'Hard-isolated local preview: it never calls workflow, connector, messaging, billing, or execution endpoints.', next: ['Define previewable workflow schema', 'Add a dedicated server-side dry-run contract', 'Prove preview cannot trigger live side effects'] },
];

function StatusTag({ children }: { children: string }) { return <span className="inline-flex items-center rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">{children}</span>; }
function PanelTitle({ icon: Icon, title, detail }: { icon: typeof Building2; title: string; detail?: string }) { return <div className="flex items-start gap-3"><div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-2.5 text-cyan-300"><Icon className="h-5 w-5" /></div><div><h2 className="font-semibold text-slate-100">{title}</h2>{detail && <p className="mt-1 text-sm text-slate-400">{detail}</p>}</div></div>; }
function TextField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) { return <label className="block space-y-1.5 text-sm text-slate-300"><span>{label}</span><input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2.5 text-slate-100 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/10" /></label>; }
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) { return <label className="block space-y-1.5 text-sm text-slate-300"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2.5 text-slate-100 outline-none focus:border-cyan-400/60">{options.map(x => <option key={x}>{x}</option>)}</select></label>; }

function CustomerCapabilityPage({ capabilityKey }: { capabilityKey: CapabilityKey }) {
  const capability = CAPABILITIES.find(item => item.key === capabilityKey)!;
  const setCurrentPage = useStore(state => state.setCurrentPage);
  const Icon = capability.icon;
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const [previewPayload, setPreviewPayload] = useState('{\n  "workflow": "",\n  "inputs": {}\n}');
  const [previewResult, setPreviewResult] = useState<{ ok: boolean; message: string; bytes?: number } | null>(null);
  const [supportCases, setSupportCases] = useState<any[]>([]);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState('');
  const [supportCollectionObserved, setSupportCollectionObserved] = useState(false);
  const supportRequestVersion = useRef(0);
  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [activityEvents, setActivityEvents] = useState<any[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [activityPage, setActivityPage] = useState(1);
  const [activityHasMore, setActivityHasMore] = useState(false);
  const [activityCategory, setActivityCategory] = useState('');
  const [activityEventType, setActivityEventType] = useState('');
  const [activityFromDate, setActivityFromDate] = useState('');
  const [activityToDate, setActivityToDate] = useState('');
  const activityRequestVersion = useRef(0);
  const loadActivity = async (requestedPage = activityPage) => {
    const requestVersion = ++activityRequestVersion.current;
    if (activityFromDate && activityToDate && activityToDate < activityFromDate) {
      setActivityEvents([]); setActivityHasMore(false); setActivityError('The end date must be on or after the start date.'); setActivityLoading(false);
      return;
    }
    setActivityLoading(true); setActivityError('');
    try {
      const result: any = await api.getCustomerActivity({
        page: requestedPage, limit: 20,
        category: activityCategory || undefined,
        event_type: activityEventType || undefined,
        from_date: activityFromDate || undefined,
        to_date: activityToDate || undefined,
      });
      if (requestVersion !== activityRequestVersion.current) return;
      setActivityEvents(Array.isArray(result?.events) ? result.events : []);
      setActivityHasMore(Boolean(result?.has_more));
    } catch (error) {
      if (requestVersion !== activityRequestVersion.current) return;
      setActivityEvents([]); setActivityHasMore(false);
      setActivityError(error instanceof Error ? error.message : 'Customer activity could not be loaded.');
    } finally { if (requestVersion === activityRequestVersion.current) setActivityLoading(false); }
  };
  const loadSupportCases = async () => {
    const requestVersion = ++supportRequestVersion.current;
    setSupportLoading(true); setSupportError(''); setSupportCases([]); setSupportCollectionObserved(false);
    try {
      const result: any = await api.getCustomerSupportCases();
      if (requestVersion !== supportRequestVersion.current) return;
      if (!Array.isArray(result?.cases)) {
        setSupportCases([]); setSupportError('Support response did not expose a recognized cases collection.');
        return;
      }
      setSupportCollectionObserved(true); setSupportCases(result.cases);
    } catch (error) {
      if (requestVersion !== supportRequestVersion.current) return;
      setSupportCases([]); setSupportCollectionObserved(false);
      setSupportError(error instanceof Error ? error.message : 'Support cases could not be loaded.');
    } finally { if (requestVersion === supportRequestVersion.current) setSupportLoading(false); }
  };
  useEffect(() => {
    if (capabilityKey === 'support') void loadSupportCases();
    return () => { supportRequestVersion.current += 1; };
  }, [capabilityKey]);
  useEffect(() => { if (capabilityKey === 'activity') void loadActivity(activityPage); }, [capabilityKey, activityPage, activityCategory, activityEventType, activityFromDate, activityToDate]);
  const submitSupportCase = async () => {
    if (!(draft.subject || '').trim() || !(draft.details || '').trim()) { setFeedback('Enter a subject and issue details before submitting.'); return; }
    setSupportSubmitting(true); setFeedback('');
    const categories: Record<string, 'account' | 'billing' | 'technical' | 'security' | 'content' | 'other'> = { 'Technical issue': 'technical', 'Account access': 'account', Billing: 'billing', 'Data and privacy': 'security', 'Feature request': 'content', Other: 'other' };
    try { const result: any = await api.createCustomerSupportCase({ subject: draft.subject.trim(), description: draft.details.trim(), category: categories[draft.category || 'Technical issue'] || 'technical', priority: ['High', 'Urgent'].includes(draft.priority || '') ? 'high' : 'normal' }); if (!result?.case?.id && !result?.case?.case_id) throw new Error('The server did not confirm a persisted support case.'); setFeedback(`Support case created and persisted: ${result.case.id || result.case.case_id}.`); setDraft({}); await loadSupportCases(); }
    catch (error) { setFeedback(error instanceof Error ? `Support case was not confirmed: ${error.message}` : 'Support case was not confirmed.'); }
    finally { setSupportSubmitting(false); }
  };
  const set = (key: string, value: string) => { setDraft(prev => ({ ...prev, [key]: value })); setFeedback(''); };
  const required = (keys: string[]) => keys.filter(key => !(draft[key] || '').trim());
  const validateDraft = (keys: string[]) => { const missing = required(keys); const labels: Record<string, string> = { name: 'Organization name', slug: 'Workspace slug', plan: 'Plan display name', subject: 'Subject', details: 'Issue details', email: 'Invitee email', contact: 'Contact email' }; setFeedback(missing.length ? `Complete the required field${missing.length > 1 ? 's' : ''}: ${missing.map(key => labels[key] || key).join(', ')}.` : 'Draft validation passed. This remains a local draft; no request was sent and no server state changed.'); };
  const resetDraft = () => { setDraft({}); setFeedback(''); };

  const summary = useMemo(() => ({ screens: CAPABILITIES.length, integrations: CAPABILITIES.filter(item => item.key === 'support' || item.key === 'activity').length, liveWrites: CAPABILITIES.filter(item => item.key === 'support').length }), []);
  return <PageContainer>
    <div className="elite-customer-capability-page space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-cyan-400/15 bg-[radial-gradient(ellipse_at_top_right,rgba(6,182,212,0.13),transparent_45%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(7,12,24,0.98))] p-5 sm:p-7">
        <div className="absolute right-4 top-4 hidden opacity-[0.08] sm:block"><Icon className="h-36 w-36" /></div>
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl"><div className="mb-3 flex flex-wrap items-center gap-2"><span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300">KDO · CUSTOMER CAPABILITY SURFACE</span><StatusTag>Frontend foundation</StatusTag></div><h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{capability.title}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">{capability.description}</p></div>
          <div className="relative grid grid-cols-3 gap-2 sm:min-w-[300px]">{[{ label: 'Capability surfaces', value: String(summary.screens) }, { label: 'Live writes wired', value: String(summary.liveWrites) }, { label: 'Fake records', value: '0' }].map(item => <div key={item.label} className="rounded-xl border border-white/10 bg-black/20 p-3"><div className="text-xl font-semibold tabular-nums text-white">{item.value}</div><div className="mt-1 text-[10px] leading-4 text-slate-400">{item.label}</div></div>)}</div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{CAPABILITIES.map((item, index) => { const ItemIcon = item.icon; const active = item.key === capabilityKey; return <button type="button" key={item.key} onClick={() => setCurrentPage(`customer-${item.key}`)} aria-current={active ? 'page' : undefined} className={`group rounded-xl border p-3 text-left transition ${active ? 'border-cyan-400/40 bg-cyan-400/[0.09] shadow-[0_0_24px_-16px_rgba(34,211,238,0.8)]' : 'border-white/[0.08] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]'}`}><div className="flex items-start justify-between gap-2"><span className={`rounded-lg p-2 ${active ? 'bg-cyan-400/15 text-cyan-300' : 'bg-white/5 text-slate-400'}`}><ItemIcon className="h-4 w-4" /></span><span className="font-mono text-[10px] text-slate-600">0{index + 1}</span></div><div className="mt-3 text-sm font-semibold text-slate-100">{item.title}</div><div className="mt-1 text-xs text-slate-500">{item.eyebrow}</div></button>; })}</div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]">
        <Card variant="glass" className="space-y-5 border-white/[0.08] p-4 sm:p-6">
          {capabilityKey === 'organization' && <>
            <PanelTitle icon={Building2} title="Organization workspace" detail="Create a validated organization draft and define the intended lifecycle fields." />
            <div className="grid gap-4 sm:grid-cols-2"><TextField label="Organization name *" value={draft.name || ''} onChange={v => set('name', v)} placeholder="Legal or trading name" /><TextField label="Workspace slug *" value={draft.slug || ''} onChange={v => set('slug', v.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} placeholder="your-organization" /><SelectField label="Organization type" value={draft.type || 'Company'} onChange={v => set('type', v)} options={['Company', 'Agency', 'Non-profit', 'Sole proprietor', 'Other']} /><SelectField label="Preferred region" value={draft.region || 'Not selected'} onChange={v => set('region', v)} options={['Not selected', 'Africa', 'Europe', 'North America', 'South America', 'Asia Pacific']} /></div>
            <div className="rounded-xl border border-white/[0.08] bg-black/20 p-4"><div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Lifecycle design</div><div className="mt-3 grid gap-2 sm:grid-cols-3">{['Draft → verified', 'Owner → members', 'Active → suspended'].map((x, i) => <div key={x} className="rounded-lg border border-white/[0.06] p-3"><div className="font-mono text-[10px] text-cyan-300">0{i + 1}</div><div className="mt-1 text-xs text-slate-300">{x}</div></div>)}</div></div>
            <div className="flex flex-wrap gap-2"><Button onClick={() => validateDraft(['name', 'slug'])} leftIcon={<BadgeCheck className="h-4 w-4" />}>Validate organization draft</Button><Button variant="outline" onClick={resetDraft}>Clear draft</Button></div>
          </>}
          {capabilityKey === 'billing' && <>
            <PanelTitle icon={CreditCard} title="Commercial model workspace" detail="Configure the intended plan and entitlement model before connecting billing services." />
            <div className="grid gap-4 sm:grid-cols-2"><TextField label="Plan display name *" value={draft.plan || ''} onChange={v => set('plan', v)} placeholder="e.g. Growth" /><SelectField label="Billing cadence" value={draft.cadence || 'Monthly'} onChange={v => set('cadence', v)} options={['Monthly', 'Annual', 'Usage-based', 'Contract / negotiated']} /><TextField label="Included seats / units" value={draft.units || ''} onChange={v => set('units', v)} placeholder="Define a limit" /><SelectField label="Overage policy" value={draft.overage || 'Not decided'} onChange={v => set('overage', v)} options={['Not decided', 'Block at limit', 'Notify and allow', 'Metered overage']} /></div>
            <div className="grid gap-3 sm:grid-cols-3">{[{ title: 'Entitlements', text: 'Feature and usage gates' }, { title: 'Invoice lifecycle', text: 'Draft, issued, paid, void' }, { title: 'Payment reconciliation', text: 'Provider events and ledger' }].map(x => <div key={x.title} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"><CreditCard className="h-4 w-4 text-cyan-300"/><div className="mt-2 text-sm font-medium text-slate-200">{x.title}</div><div className="mt-1 text-xs text-slate-500">{x.text}</div></div>)}</div>
            <div className="flex flex-wrap gap-2"><Button onClick={() => validateDraft(['plan'])}>Validate plan draft</Button><Button variant="outline" onClick={resetDraft}>Clear draft</Button></div>
          </>}
          {capabilityKey === 'support' && <>
            <PanelTitle icon={LifeBuoy} title="Create a support case" detail="Submits to the authenticated customer API. A case appears below only after the server confirms persistence." />
            <div className="grid gap-4 sm:grid-cols-2"><TextField label="Subject *" value={draft.subject || ''} onChange={v => set('subject', v)} placeholder="Briefly describe the issue" /><SelectField label="Category" value={draft.category || 'Technical issue'} onChange={v => set('category', v)} options={['Technical issue', 'Account access', 'Billing', 'Data and privacy', 'Feature request', 'Other']} /><SelectField label="Priority" value={draft.priority || 'Normal'} onChange={v => set('priority', v)} options={['Low', 'Normal', 'High', 'Urgent']} /><TextField label="Related reference (optional)" value={draft.reference || ''} onChange={v => set('reference', v)} placeholder="Request or incident ID" /></div>
            <label className="block space-y-1.5 text-sm text-slate-300">Issue details *<textarea value={draft.details || ''} onChange={e => set('details', e.target.value)} rows={5} placeholder="Describe the expected result, what happened, and steps to reproduce…" className="w-full resize-y rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2.5 text-slate-100 outline-none focus:border-cyan-400/60" /></label>
            <div className="flex flex-wrap gap-2"><Button disabled={supportSubmitting} onClick={() => void submitSupportCase()} leftIcon={<LifeBuoy className="h-4 w-4" />}>{supportSubmitting ? 'Submitting…' : 'Submit support case'}</Button><Button variant="outline" onClick={() => { resetDraft(); }}>Clear draft</Button><Button variant="outline" onClick={() => void loadSupportCases()} leftIcon={<RefreshCw className="h-4 w-4" />}>Refresh cases</Button></div>
            <div className="mt-6 border-t border-white/[0.08] pt-5"><div className="mb-3 flex items-center justify-between gap-3"><h3 className="font-semibold text-slate-100">Your support cases</h3><span className="text-xs text-slate-500">{supportCollectionObserved ? `${supportCases.length} loaded` : "SOURCE UNKNOWN"}</span></div>{supportLoading && <p className="text-sm text-slate-400">Loading cases from the customer API…</p>}{supportError && <div role="alert" className="mb-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-3 text-sm text-amber-200">Live support data unavailable: {supportError}</div>}{!supportLoading && !supportError && supportCollectionObserved && supportCases.length === 0 && <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-500">The server returned an explicitly empty support-case collection. This is not replaced with sample data.</p>}<div className="space-y-2">{supportCases.map((item: any) => <div key={String(item.id)} className="rounded-xl border border-white/[0.08] bg-black/15 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="font-medium text-slate-200">{item.subject || 'Support case'}</div><span className="rounded-full border border-cyan-400/20 px-2 py-1 text-[10px] uppercase tracking-wide text-cyan-200">{String(item.status || 'unknown').replaceAll('_', ' ')}</span></div><p className="mt-1 text-xs text-slate-500">ID: {item.id} · Priority: {item.priority || 'unknown'} · Updated: {item.updated_at || item.created_at || 'unknown'}</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">{item.description}</p></div>)}</div></div>
          </>}
          {capabilityKey === 'team' && <>
            <PanelTitle icon={Users} title="Team access design" detail="Prepare an invitation with explicit role intent. Actual authorization must be enforced by the backend." />
            <div className="grid gap-4 sm:grid-cols-2"><TextField label="Invitee email *" type="email" value={draft.email || ''} onChange={v => set('email', v)} placeholder="colleague@company.com" /><SelectField label="Proposed role" value={draft.role || 'Member'} onChange={v => set('role', v)} options={['Member', 'Analyst', 'Billing manager', 'Workspace administrator', 'Read-only']} /></div>
            <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><ShieldCheck className="h-4 w-4 text-cyan-300"/>Access-control principles</div><ul className="mt-3 space-y-2 text-sm text-slate-400">{['Deny by default; grant only required permissions.', 'Re-check role and tenant membership on every server mutation.', 'Invitation tokens must expire and be single-use.', 'Role changes must create an auditable event.'].map(x => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"/>{x}</li>)}</ul></div>
            <div className="flex flex-wrap gap-2"><Button onClick={() => validateDraft(['email'])} leftIcon={<MailPlus className="h-4 w-4"/>}>Validate invitation draft</Button><Button variant="outline" onClick={resetDraft}>Clear draft</Button></div>
          </>}
          {capabilityKey === 'privacy' && <>
            <PanelTitle icon={FileKey2} title="Privacy request intake" detail="Capture intent and scope. No export job or deletion action can be initiated from this screen." />
            <div className="grid gap-4 sm:grid-cols-2"><SelectField label="Request type" value={draft.requestType || 'Data export'} onChange={v => set('requestType', v)} options={['Data export', 'Account deletion', 'Correct personal data', 'Access request', 'Restrict processing', 'Other privacy request']} /><SelectField label="Scope" value={draft.scope || 'My account'} onChange={v => set('scope', v)} options={['My account', 'My organization', 'Specific data category']} /></div>
            <TextField label="Contact email *" type="email" value={draft.contact || ''} onChange={v => set('contact', v)} placeholder="Address for verification and updates" />
            <label className="block space-y-1.5 text-sm text-slate-300">Additional details<textarea value={draft.notes || ''} onChange={e => set('notes', e.target.value)} rows={4} placeholder="Describe the data or request context without including passwords or secrets…" className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2.5 text-slate-100 outline-none focus:border-cyan-400/60" /></label>
            <div className="rounded-xl border border-rose-400/15 bg-rose-400/[0.04] p-3 text-sm text-slate-300"><LockKeyhole className="mr-2 inline h-4 w-4 text-rose-300"/>Deletion requires identity verification, retention-policy checks, an auditable job, and a clear recovery/irreversibility warning.</div>
            <div className="flex flex-wrap gap-2"><Button onClick={() => validateDraft(['contact'])}>Validate request draft</Button><Button variant="outline" onClick={resetDraft}>Clear draft</Button></div>
          </>}
          {capabilityKey === 'activity' && <>
            <PanelTitle icon={Activity} title="Customer-visible activity stream" detail="Persisted events only · tenant-scoped on the server · sensitive payloads redacted." />
            <div className="grid gap-3 sm:grid-cols-3">{[{ title: 'Identity & team', text: 'Profile, invitation, role and membership events' }, { title: 'Organization', text: 'Workspace settings changes without exposing old or new private values' }, { title: 'Support & privacy', text: 'Case lifecycle and privacy-request actions without message bodies or request details' }].map(x => <div key={x.title} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"><FileClock className="h-4 w-4 text-cyan-300"/><div className="mt-2 text-sm font-semibold text-slate-200">{x.title}</div><p className="mt-1 text-xs leading-5 text-slate-500">{x.text}</p></div>)}</div>
            <div className="rounded-xl border border-white/[0.08] bg-black/15 p-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2"><Filter className="h-4 w-4 text-cyan-300"/><span className="text-sm font-semibold text-slate-200">Filter activity</span><span className="text-xs text-slate-500">Filters apply to server queries.</span></div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <SelectField label="Category" value={activityCategory || 'All categories'} onChange={v => { setActivityCategory(v === 'All categories' ? '' : v); setActivityPage(1); }} options={['All categories', 'identity', 'organization', 'support', 'privacy', 'billing', 'usage']} />
                <SelectField label="Event type" value={activityEventType || 'All event types'} onChange={v => { setActivityEventType(v === 'All event types' ? '' : v); setActivityPage(1); }} options={['All event types', 'account.profile_updated', 'organization.updated', 'team.invitation_created', 'team.member_role_updated', 'team.member_removed', 'support.case_created', 'support.reply_added', 'support.escalation_requested', 'privacy.request_submitted', 'usage.limit_approached', 'usage.limit_reached']} />
                <TextField label="From date (UTC)" type="date" value={activityFromDate} onChange={v => { setActivityFromDate(v); setActivityPage(1); }} />
                <TextField label="To date (UTC)" type="date" value={activityToDate} onChange={v => { setActivityToDate(v); setActivityPage(1); }} />
              </div>
              <div className="flex flex-wrap gap-2"><Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4"/>} disabled={activityLoading || Boolean(activityFromDate && activityToDate && activityToDate < activityFromDate)} onClick={() => void loadActivity(activityPage)}>{activityLoading ? 'Refreshing…' : 'Refresh activity'}</Button><Button variant="outline" onClick={() => { setActivityCategory(''); setActivityEventType(''); setActivityFromDate(''); setActivityToDate(''); setActivityPage(1); }}>Clear filters</Button></div>
              <p className="text-xs leading-5 text-slate-500">Usage and billing event filters are reserved for trusted producers that are not yet connected. Those events are never fabricated to fill the timeline.</p>
              {activityFromDate && activityToDate && activityToDate < activityFromDate && <p role="alert" className="text-sm text-rose-300">The end date must be on or after the start date.</p>}
            </div>
            {activityError && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-4 text-sm text-amber-200"><CircleAlert className="mr-2 inline h-4 w-4"/>Live activity unavailable: {activityError}. Confirm the Phase 51 migration is applied and the authenticated backend is reachable.</div>}
            {activityLoading && <p className="text-sm text-slate-400">Loading persisted activity from the customer API…</p>}
            {!activityLoading && !activityError && activityEvents.length === 0 && <div className="rounded-2xl border border-dashed border-white/15 bg-black/15 px-5 py-10 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]"><Activity className="h-5 w-5 text-slate-400"/></div><h3 className="mt-4 font-semibold text-slate-200">No matching activity records</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">The server returned no matching persisted events. This timeline never fills gaps with sample or simulated records. Events created before Phase 51 may not be backfilled.</p></div>}
            <div className="space-y-3">{activityEvents.map((event: any, index: number) => <article key={event.id || `${event.event_type}-${event.occurred_at}-${index}`} className="relative rounded-xl border border-white/[0.08] bg-white/[0.025] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-start gap-3"><div className="mt-0.5 rounded-lg border border-cyan-400/20 bg-cyan-400/[0.06] p-2 text-cyan-300"><Activity className="h-4 w-4"/></div><div><h3 className="font-semibold text-slate-100">{event.title}</h3><p className="mt-1 text-sm leading-5 text-slate-400">{event.summary}</p><p className="mt-2 text-xs text-slate-500">{event.actor_label || 'System'}{event.resource_type ? ` · ${String(event.resource_type).replaceAll('_', ' ')}` : ''}{event.resource_id ? ` · Ref ${event.resource_id}` : ''}</p></div></div><div className="text-right"><span className="rounded-full border border-cyan-400/20 bg-cyan-400/[0.05] px-2 py-1 text-[10px] uppercase tracking-wide text-cyan-200">{event.category}</span><p className="mt-2 text-xs text-slate-500">{event.occurred_at ? new Date(event.occurred_at).toLocaleString() : 'Time unavailable'}</p></div></div>{event.metadata && Object.keys(event.metadata).length > 0 && <div className="mt-3 flex flex-wrap gap-2 border-t border-white/[0.06] pt-3">{Object.entries(event.metadata).map(([key, value]) => <span key={key} className="rounded-lg border border-white/[0.07] bg-black/20 px-2 py-1 text-xs text-slate-400">{key.replaceAll('_', ' ')}: <span className="text-slate-200">{String(value)}</span></span>)}</div>}</article>)}</div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4"><span className="text-xs text-slate-500">Page {activityPage} · {activityEvents.length} event(s) on this page · newest first</span><div className="flex gap-2"><Button variant="outline" disabled={activityLoading || activityPage <= 1} leftIcon={<ChevronLeft className="h-4 w-4"/>} onClick={() => setActivityPage(p => Math.max(1, p - 1))}>Previous</Button><Button variant="outline" disabled={activityLoading || !activityHasMore} rightIcon={<ChevronRight className="h-4 w-4"/>} onClick={() => setActivityPage(p => p + 1)}>Next</Button></div></div>
          </>}
          {capabilityKey === 'preview' && <>
            <PanelTitle icon={FlaskConical} title="Isolated workflow payload validator" detail="Validate JSON structure locally. This does not execute, schedule, publish, send, charge, or call any backend." />
            <div className="flex flex-wrap gap-2"><Badge variant="success">LOCAL ONLY</Badge><Badge variant="secondary">NO NETWORK REQUESTS</Badge><Badge variant="warning">NOT A LIVE DRY-RUN</Badge></div>
            <label className="block space-y-1.5 text-sm text-slate-300">Workflow input JSON<textarea spellCheck={false} value={previewPayload} onChange={e => { setPreviewPayload(e.target.value); setPreviewResult(null); }} rows={10} className="w-full rounded-xl border border-white/10 bg-[#070b13] px-3 py-3 font-mono text-xs leading-5 text-cyan-100 outline-none focus:border-cyan-400/60" /></label>
            <div className="flex flex-wrap gap-2"><Button leftIcon={<Zap className="h-4 w-4"/>} onClick={() => { try { const parsed = JSON.parse(previewPayload); if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Root value must be a JSON object.'); setPreviewResult({ ok: true, message: 'Valid JSON object. No workflow was executed.', bytes: new TextEncoder().encode(previewPayload).length }); } catch (err) { setPreviewResult({ ok: false, message: err instanceof Error ? err.message : 'Invalid JSON.' }); } }}>Validate locally</Button><Button variant="outline" onClick={() => { setPreviewPayload('{\n  "workflow": "",\n  "inputs": {}\n}'); setPreviewResult(null); }}>Reset example</Button></div>
            {previewResult && <div className={`rounded-xl border p-4 ${previewResult.ok ? 'border-emerald-400/20 bg-emerald-400/[0.05]' : 'border-rose-400/20 bg-rose-400/[0.05]'}`}><div className="flex items-center gap-2 font-semibold text-slate-100">{previewResult.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-400"/> : <CircleAlert className="h-4 w-4 text-rose-400"/>}{previewResult.ok ? 'Local validation passed' : 'Local validation failed'}</div><p className="mt-2 text-sm text-slate-300">{previewResult.message}</p>{previewResult.ok && <p className="mt-1 text-xs text-slate-500">Payload size: {previewResult.bytes} bytes · browser-only check</p>}</div>}
          </>}
          {feedback && <div role="status" className={`rounded-xl border p-3 text-sm ${feedback.startsWith('Draft validation passed') ? 'border-emerald-400/20 bg-emerald-400/[0.05] text-emerald-200' : 'border-amber-400/20 bg-amber-400/[0.05] text-amber-200'}`}>{feedback}</div>}
        </Card>

        <div className="space-y-4">
          <Card variant="glass" className="space-y-4 border-amber-400/15 p-4 sm:p-5"><div className="flex items-center gap-2"><CircleAlert className="h-5 w-5 text-amber-300"/><h2 className="font-semibold text-slate-100">Integration truth</h2></div><StatusTag>{capabilityKey === 'activity' ? 'API-backed · migration required' : 'Backend contract pending'}</StatusTag><p className="text-sm leading-6 text-slate-400">{capability.contract}</p><div className="rounded-xl border border-white/[0.07] bg-black/20 p-3"><div className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">Current safety boundary</div><p className="mt-2 text-sm leading-6 text-slate-300">{capability.boundary}</p></div><div className="flex items-start gap-2 text-xs leading-5 text-slate-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300"/>The UI does not treat an admin screen, a form, or a client-side selection as proof of server capability or authorization.</div></Card>
          <Card variant="glass" className="space-y-4 border-white/[0.08] p-4 sm:p-5"><div className="flex items-center gap-2"><Workflow className="h-5 w-5 text-cyan-300"/><h2 className="font-semibold text-slate-100">Backend delivery gates</h2></div><div className="space-y-3">{capability.next.map((item, i) => <div key={item} className="flex gap-3"><div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/[0.06] font-mono text-[10px] text-cyan-300">{i + 1}</div><p className="pt-0.5 text-sm leading-5 text-slate-400">{item}</p></div>)}</div><div className="border-t border-white/[0.07] pt-3"><div className="flex items-center gap-2 text-xs text-slate-500"><RefreshCw className="h-3.5 w-3.5"/>Connect only after contract and auth evidence exist</div></div></Card>
          <Card variant="glass" className="border-white/[0.08] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><ArrowRight className="h-4 w-4 text-cyan-300"/>Implementation posture</div><p className="mt-2 text-sm leading-6 text-slate-400">Designed for real API integration, accessible states, tenant isolation, auditable mutations, and mobile-first use. Unsupported operations remain explicitly gated.</p></Card>
        </div>
      </div>
    </div>
  </PageContainer>;
}

export function CustomerOrganizationPage() { return <CustomerCapabilityPage capabilityKey="organization" />; }
export function CustomerBillingPage() { return <CustomerCapabilityPage capabilityKey="billing" />; }
export function CustomerSupportPage() { return <CustomerCapabilityPage capabilityKey="support" />; }
export function CustomerTeamPage() { return <CustomerCapabilityPage capabilityKey="team" />; }
export function CustomerPrivacyPage() { return <CustomerCapabilityPage capabilityKey="privacy" />; }
export function CustomerActivityPage() { return <CustomerCapabilityPage capabilityKey="activity" />; }
export function CustomerWorkflowPreviewPage() { return <CustomerCapabilityPage capabilityKey="preview" />; }
