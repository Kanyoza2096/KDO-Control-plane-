import fs from 'node:fs';
import assert from 'node:assert/strict';

const page = fs.readFileSync('src/pages/Scheduler/index.tsx', 'utf8');
const card = fs.readFileSync('src/components/scheduler/BrandSchedulerCard.tsx', 'utf8');
const timeline = fs.readFileSync('src/components/scheduler/SchedulerTimeline.tsx', 'utf8');

const checks = [
  ['page derives an explicit LOADING/ERROR/UNAVAILABLE/STALE/OBSERVED state', page.includes("query.isLoading && !hasUsableSnapshot ? 'LOADING'") && page.includes("query.isError && !hasUsableSnapshot ? 'ERROR'") && page.includes("scheduleUnavailable ? 'UNAVAILABLE'") && page.includes("scheduleStale ? 'STALE'") && page.includes(": 'OBSERVED'")],
  ['page exposes source, workspace, observation time and state', page.includes('SOURCE <span className="text-slate-400">GET /schedule') && page.includes("WORKSPACE <span className=\"text-slate-400\">{workspaceId || 'UNBOUND'}") && page.includes("OBSERVED <span className=\"text-slate-400\">{query.dataUpdatedAt ? new Date(query.dataUpdatedAt).toLocaleString() : 'NOT RECORDED'}") && page.includes('STATE <span className={schedulerStateTone}>{schedulerState}')],
  ['activity indicator reports observation, not readiness', page.includes('idleLabel="OBSERVED"') && !page.includes('idleLabel="READY"')],
  ['trigger capability is described as available, not universally enabled', page.includes('PER-BRAND TRIGGER AVAILABLE') && !page.includes('PER-BRAND TRIGGER ENABLED')],
  ['summary tiles do not use green or violet for activity', !page.includes("'emerald'") && !page.includes("'violet'") && page.includes("accent: 'cyan' | 'amber' | 'slate'")],
  ['running state uses cyan activity language', card.includes('bg-cyan-400') && !card.includes('bg-emerald-400') && card.includes('Backend-reported running state. Activity is not a health guarantee.')],
  ['idle queue state is neutral rather than a health success badge', card.includes('<Badge variant="secondary">Idle</Badge>') && !card.includes('<Badge variant="success">Idle</Badge>')],
  ['schedule timeline uses the approved chart palette', timeline.includes('bg-teal-500/70') && !timeline.includes('bg-violet-500/70') && timeline.includes('outline-slate-300') && !timeline.includes('outline-emerald-400')],
  ['schedule timeline is described as a projection, not health', timeline.includes('role="img"') && timeline.includes('This is a temporal projection, not a health or execution claim.')],
  ['manual trigger remains workspace-guarded and confirmed', page.includes('if (!workspaceId)') && page.includes('confirmAction({') && page.includes('api.triggerBrandPost(brand.brand_id)')],
  ['no schedule mutation bypass was introduced', page.includes('api.getSchedule()') && page.includes('api.triggerBrandPost(brand.brand_id)') && !page.includes('api.createSchedule') && !page.includes('api.updateSchedule') && !page.includes('api.deleteSchedule')],
  ['create schedule remains disabled without a command contract', page.includes('disabled variant="secondary"') && page.includes('remain unavailable until KCPG exposes verified, workspace-scoped command contracts')],
  ['active workflow evidence is not claimed from a static status', card.includes('Reported workflow activity') && !card.includes('Live workflow activity') && !card.includes('Boolean(sched.status))')],
  ['latest reported status is labelled separately from active evidence', card.includes('Reported state:')],
  ['next-fire timezone is rendered as a separate line', card.includes('whitespace-pre-line') && card.includes('tomorrow\\n${timezone}')],
  ['brand identifiers wrap without splitting the timezone arbitrarily', card.includes('break-words') && !card.includes('break-all')],
  ['primary manual trigger is touch-safe on mobile', card.includes('min-h-10 w-full sm:w-auto')],
  ['scheduler components do not use success badges for activity', !page.includes('variant="success"') && !card.includes('variant="success"') && !timeline.includes('variant="success"')],
];

for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P164 SCHEDULER TRUTH AND DESIGN CERTIFICATION: PASS (${checks.length} checks)`);
