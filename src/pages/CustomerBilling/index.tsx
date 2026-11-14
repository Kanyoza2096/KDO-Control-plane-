import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, CreditCard, FileText, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { api, ApiError } from '../../lib/apiClient';

type Meter = { key: string; used: number | null; limit: number | null; usage_available: boolean; source?: string; reason?: string };
type Invoice = { id: string; provider_invoice_id: string; number?: string | null; status: string; currency?: string | null; total_minor?: number | null; issued_at?: string | null; due_at?: string | null; hosted_invoice_url?: string | null; pdf_url?: string | null };
const fmtDate = (value?: string | null) => value ? new Date(value).toLocaleDateString() : 'Not reported';
const title = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, x => x.toUpperCase());
const money = (minor?: number | null, currency?: string | null) => minor == null ? 'Not reported' : `${(minor / 100).toFixed(2)} ${currency || ''}`.trim();

export function CustomerBillingPage() {
  const workspaceId = useStore(state => state.workspaceId);
  const requestVersion = useRef(0);
  const [subscription, setSubscription] = useState<any>(null);
  const [entitlement, setEntitlement] = useState<any>(null);
  const [meters, setMeters] = useState<Meter[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [asOf, setAsOf] = useState('');
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();
  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setErrors(['Select a workspace before loading billing data.']);
      return;
    }

    setLoading(true);
    const results = await Promise.allSettled([api.getCustomerSubscription(), api.getCustomerUsage(), api.getCustomerInvoices()]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const failures: string[] = [];
    const unsuccessful = (value: any) => !value || typeof value !== 'object' || value.ok === false || typeof value.error === 'string';

    const subscriptionResult = results[0];
    if (subscriptionResult.status === 'fulfilled' && !unsuccessful(subscriptionResult.value)
      && (subscriptionResult.value?.subscription !== undefined || subscriptionResult.value?.organization_entitlement !== undefined)) {
      setSubscription(subscriptionResult.value.subscription ?? null);
      setEntitlement(subscriptionResult.value.organization_entitlement ?? null);
    } else {
      failures.push('Subscription: ' + (subscriptionResult.status === 'rejected' && subscriptionResult.reason instanceof ApiError ? subscriptionResult.reason.message : 'backend data unavailable or malformed'));
    }

    const usageResult = results[1];
    if (usageResult.status === 'fulfilled' && !unsuccessful(usageResult.value) && Array.isArray(usageResult.value?.meters)) {
      setMeters(usageResult.value.meters);
      setAsOf(typeof usageResult.value.as_of === 'string' ? usageResult.value.as_of : '');
    } else {
      failures.push('Usage: ' + (usageResult.status === 'rejected' && usageResult.reason instanceof ApiError ? usageResult.reason.message : 'backend data unavailable or malformed'));
    }

    const invoiceResult = results[2];
    if (invoiceResult.status === 'fulfilled' && !unsuccessful(invoiceResult.value) && Array.isArray(invoiceResult.value?.invoices)) {
      setInvoices(invoiceResult.value.invoices);
    } else {
      failures.push('Invoices: ' + (invoiceResult.status === 'rejected' && invoiceResult.reason instanceof ApiError ? invoiceResult.reason.message : 'backend data unavailable or malformed'));
    }

    const readAt = new Date().toISOString();
    setErrors(failures);
    if (failures.length === 0) { setLastCompleteRead(readAt); setLastPartialRead(undefined); }
    else setLastPartialRead(readAt);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setSubscription(null);
    setEntitlement(null);
    setMeters([]);
    setInvoices([]);
    setErrors([]);
    setAsOf('');
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  return <PageContainer><div className="mx-auto max-w-6xl space-y-5">
    <header className="rounded-2xl border border-cyan-400/15 bg-[radial-gradient(ellipse_at_top_right,rgba(6,182,212,0.12),transparent_45%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(7,12,24,0.98))] p-5 sm:p-7"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300">KDO · COMMERCIAL CONTROL</div><h1 className="text-2xl font-bold text-white sm:text-3xl">Plans, Subscriptions & Billing</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Live read views of persisted subscription, workspace entitlements, usage meters, and invoice records. Payment-changing actions remain disabled until provider configuration and reconciliation are verified.</p></div><button onClick={() => void load()} disabled={loading} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-sm text-slate-100 disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''}/>Refresh data</button></div><div className="mt-4 flex flex-wrap gap-2 text-xs"><span className="rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-slate-300">Workspace: <strong className="break-all text-white">{workspaceId || 'Not selected'}</strong></span><span className="rounded-full border border-amber-400/20 bg-amber-400/5 px-3 py-1.5 text-amber-200">Read-only · No charges submitted</span></div></header>
    {errors.length > 0 && <div role="status" className="rounded-xl border border-amber-400/25 bg-amber-950/20 p-3 text-sm text-amber-200"><div className="flex gap-2"><TriangleAlert size={17} className="mt-0.5 shrink-0"/><span>Partial billing refresh. Failed sources: {errors.join('; ')}. Previously observed values are retained for this workspace and may be stale.</span></div>{lastCompleteRead && <div className="mt-1 pl-6 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</div>}</div>}
    <BentoGrid className="grid-cols-1 md:grid-cols-3 md:auto-rows-[150px]" aria-label="Billing overview">
      <BentoItem span="stat"><Card variant="glass" className="h-full space-y-2 p-4"><div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-400"><CreditCard size={15}/> Persisted subscription</div><div className="text-xl font-semibold text-white">{subscription?.plan || entitlement?.plan || 'Plan not reported'}</div><div className="text-sm text-slate-400">Status: <span className="text-slate-200">{subscription?.status || 'No subscription record'}</span></div><div className="text-xs text-slate-500">{subscription?.current_period_end ? `Period ends ${fmtDate(subscription.current_period_end)}` : 'Billing period not reported'}</div></Card></BentoItem>
      <BentoItem span="stat"><Card variant="glass" className="h-full space-y-2 p-4"><div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-400"><ShieldCheck size={15}/> Workspace entitlement</div><div className="text-xl font-semibold text-white">{entitlement?.status || 'Status not reported'}</div><div className="text-sm text-slate-400">Plan: <span className="text-slate-200">{entitlement?.plan || 'Not configured'}</span></div><div className="text-xs text-slate-500">Source: persisted workspace entitlement fields</div></Card></BentoItem>
      <BentoItem span="stat"><Card variant="glass" className="h-full space-y-2 p-4"><div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-400"><Activity size={15}/> Meter freshness</div><div className="text-xl font-semibold text-white">{asOf ? fmtDate(asOf) : 'Not available'}</div><div className="text-sm text-slate-400">{meters.filter(m => m.usage_available).length} of {meters.length} usage sources available</div><div className="text-xs text-slate-500">Unavailable meters are not treated as zero.</div></Card></BentoItem>
    </BentoGrid>
    {(lastCompleteRead || lastPartialRead) && <div className="text-[10px] font-mono text-slate-500">Last complete read: {lastCompleteRead ? new Date(lastCompleteRead).toLocaleString() : 'NOT CONFIRMED'}{lastPartialRead ? ` · Latest partial read: ${new Date(lastPartialRead).toLocaleString()}` : ''}</div>}
    <Card variant="glass" className="space-y-4 p-4 sm:p-6"><div><h2 className="font-semibold text-white">Usage & limits</h2><p className="mt-1 text-sm text-slate-400">Counts and limits are sourced from backend tables and persisted workspace entitlements.</p></div>{!meters.length ? <p className="rounded-lg border border-white/10 p-4 text-sm text-slate-400">No usage meter data returned. Refresh or check backend availability.</p> : <div className="space-y-3">{meters.map(m => { const pct = m.usage_available && m.limit != null && m.limit > 0 && m.used != null ? Math.min(100, m.used / m.limit * 100) : null; return <div key={m.key} className="rounded-xl border border-white/[0.08] bg-black/20 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><div className="font-medium text-slate-100">{title(m.key)}</div><div className="mt-1 text-xs text-slate-500">Source: {m.source || 'Not reported'}</div></div><div className="text-right text-sm text-slate-200">{m.usage_available ? (m.used == null ? 'Usage not reported' : m.used.toLocaleString()) : 'Unavailable'} <span className="text-slate-500">/ {m.limit == null ? 'No limit reported' : m.limit.toLocaleString()}</span></div></div>{pct != null && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400" style={{ width: `${pct}%` }}/></div>}{!m.usage_available && <div className="mt-2 text-xs text-amber-300">{m.reason || 'Usage source unavailable'}</div>}</div>; })}</div>}</Card>
    <Card variant="glass" className="space-y-4 p-4 sm:p-6"><div className="flex items-center gap-2"><FileText size={18} className="text-cyan-300"/><div><h2 className="font-semibold text-white">Invoice history</h2><p className="mt-1 text-sm text-slate-400">Only persisted invoice ledger records are displayed.</p></div></div>{!invoices.length ? <div className="rounded-xl border border-dashed border-white/10 p-6 text-center"><FileText size={22} className="mx-auto text-slate-500"/><p className="mt-2 text-sm text-slate-300">No invoice records were returned.</p><p className="mt-1 text-xs text-slate-500">This is not proof that no provider-side invoices exist. Invoice synchronization must populate the KDO ledger.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b border-white/10 text-xs uppercase text-slate-500"><th className="p-3">Invoice</th><th className="p-3">Status</th><th className="p-3">Total</th><th className="p-3">Issued</th><th className="p-3">Due</th><th className="p-3">Document</th></tr></thead><tbody>{invoices.map(inv => <tr key={inv.id} className="border-b border-white/[0.06] text-slate-300"><td className="p-3">{inv.number || inv.provider_invoice_id}</td><td className="p-3">{inv.status}</td><td className="p-3">{money(inv.total_minor, inv.currency)}</td><td className="p-3">{fmtDate(inv.issued_at)}</td><td className="p-3">{fmtDate(inv.due_at)}</td><td className="p-3">{inv.hosted_invoice_url && /^https:\/\//.test(inv.hosted_invoice_url) ? <a className="text-cyan-300 underline" href={inv.hosted_invoice_url} target="_blank" rel="noreferrer">Open invoice</a> : inv.pdf_url && /^https:\/\//.test(inv.pdf_url) ? <a className="text-cyan-300 underline" href={inv.pdf_url} target="_blank" rel="noreferrer">Open PDF</a> : 'Not available'}</td></tr>)}</tbody></table></div>}</Card>
    <div className="flex items-start gap-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.035] p-4 text-sm text-slate-300"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-amber-300"/><div><strong className="text-slate-100">Payment actions are intentionally unavailable.</strong><p className="mt-1 text-slate-400">This page does not start checkout, change plans, cancel subscriptions, or claim payments succeeded. Those actions require validated provider price IDs, verified webhook signatures, idempotent reconciliation, and a tested customer billing lifecycle.</p></div></div>
  </div></PageContainer>;
}
