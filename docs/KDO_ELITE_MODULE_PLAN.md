# KDO Elite Phase — Module Plan

Status: reviewable plan after independent review of PRs #195–#199.
Base branch: `KDO` at `1260b398`. Integration branch: `integration/elite-phase1-5`.
This plan preserves existing routes and behaviour. It does not authorize merge or production deployment.

## Rules used

- A module is **contract-backed** only when a registered route has a named API method or governed command.
- A module without a real backend contract is labelled **unavailable**. No page, endpoint, or telemetry is invented.
- Readiness and status language must distinguish success, empty success, failure, unknown and stale.
- Mutations remain on `runGovernedCommand`. Preview screens never dispatch.
- The Engineering repository-binding UI from PRs #193/#194 is preserved unchanged.

## Module status

| Module | Current route(s) | Contract evidence | Status | Next safe work |
| --- | --- | --- | --- | --- |
| Overview | `dashboard` (label Mission Control) | `getCommandCenterSituation`, `getDashboardLive`, `getGatewayObservability`, `getGatewaySlo` | Contract-backed, implemented | Keep the authoritative aggregate; add per-source evidence only from existing `sources` status. |
| Scheduler | `scheduler` | `getSchedule`, governed `triggerBrandPost` | Partially contract-backed | Read-only schedule plus immediate post. Schedule create/edit/pause/resume remain unavailable because no contract is registered. |
| Brands | `brands` | `getBrands`, governed `brand.create` | Contract-backed | Read-only inventory and governed create with live KCPG registration. No brand deletion or editing is claimed. |
| Content / Publishing | `content`, `posts`, Director publishing operations | `getBotStatus`, `getContentCandidates`, `getContentQueue`, `getBrands`, `getPosts`, `getPostsPerformance` | Partially contract-backed | Content queue and post evidence are real. There is no dedicated Publishing route; publishing remains inside Director and must stay unavailable elsewhere. |
| Campaigns | none | none | **Unavailable** | Do not create a Campaigns page until a backend contract exists. Campaigns must not be inferred from posts or scheduler data. |
| Mission Control | `dashboard`, `system-command-center`, Director Mission Control projection | `getCommandCenterSituation`, `getDirectorTasks`, `getDirectorStatus` | Contract-backed, implemented | Timeline now separates OBSERVED / EMPTY / UNAVAILABLE / UNKNOWN per source and rejects invalid timestamps. |
| AI Software Engineering | `software-engineering` | `getRepos`, existing worker credential UI | Contract-backed; repository binding merged | Preserve #193/#194 repository-binding UI. Do not rewrite its source or behaviour. |
| Governance | `security-governance`, `tool-governance`, `governance-operations`, truth pages | `getGuardianStatus`, `getGuardianIssues`, `getCouncilStats`, `getCouncilHistory` | Contract-backed, partially aligned | Add detailed alignment records only after verifying each page's actual API calls. |
| Approvals | `approval-workbench`, `tasks` | `getDirectorTasks`, governed `director.task.approve`, `director.task.reject`, `director.task.verify_outcome` | Contract-backed | Keep explicit pass/fail/unknown gates and acknowledgement. Do not clear an approval on unknown authority. |
| Audit | `audit` | `getAuditLogs` | Contract-backed | Read-only log evidence. The local forensic inventory stays pinned to `1260b398`; post-audit routes are listed separately. |
| Integrations | `integrations`, `connector-fabric` | `getIntegrations`, `getPlugins`, `getConnectorFabricReadModel` | Contract-backed | Read-only provider inventory. No connection creation or credential mutation is claimed. |
| Health | `system-situation`, `reliability-operations`, `heartbeat` | `getCommandCenterSituation`, `getDeepHealth`, `getSystemHealth`, `getHeartbeatStatus` | Contract-backed; no dedicated Health route | Use existing health surfaces. Do not add a new Health page without a contract. |
| Intelligence | `organism-intelligence`, `ai-fabric`, `ai-control-plane`, `brain` | 11 named organism sources; `getAIProfiles`, `getWorkforceExecutionStatus`, `getCommandCenterReadModel`, `getOrganismMind` | Contract-backed, implemented | Positive readiness now becomes STALE or UNKNOWN when observation time is old, missing or invalid. |
| Memory | none dedicated | `getKnowledge` belongs to Knowledge Base, not Memory | **Unavailable** | Do not relabel Knowledge Base as Memory. A Memory module needs its own backend contract and evidence model. |
| Analytics | `analytics`, `apianalytics` | `getAnalyticsPerformance`, `getMetrics` | Contract-backed | Read-only charts. Keep empty, failed and stale sources visibly distinct. |
| Workspace | `workspaces`, `customer-settings` | `getWorkspaces`, `switchWorkspace`, governed `workspace.create` | Contract-backed; session binding is local | Preserve workspace isolation. Never reuse observations across workspace changes. |
| Settings | `settings`, `customer-settings` | `settings` alignment names only `example`; `customer-settings` is local-tool | **Not contract-verified** | Treat Settings as local/system information until a real endpoint is registered. Do not claim server-side profile or cluster mutation. |

## Implemented in this remediation

- **MissionTimeline** (PR #198 area): per-source evidence cards, partial-timeline warning, invalid timestamp handling, exact status-token mapping, regression tests.
- **Command Intake** (PR #197 area): fail-closed required descriptor fields, UNKNOWN optional contract parity, tri-state Guardian posture, registered-only cancellation, regression tests.
- **Organism Intelligence** (PR #199 area): STALE/UNKNOWN freshness posture, overlap and out-of-order guards, workspace-change invalidation, verified source paths, regression tests.
- **Shell** (PR #196 area): active-section expansion, mobile breakpoint, auth-gated truth bar, regression checks.
- **Audit** (PR #195 area): baseline pinned to `1260b398`; `command-intake` and `organism-intelligence` recorded as post-audit additions.

## Explicitly not done

- No merge, retarget, close, or deployment of PRs #195–#199.
- No direct commit to `KDO`.
- No Campaigns or Memory page invented.
- No backend freshness budget invented; Organism Intelligence reuses `classifyFreshness`.
- No runtime probing claimed by the route truth bar.
