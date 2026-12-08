# Mission Control → KDO Command Center: panel mapping

Upstream: `builderz-labs/mission-control` @ `60e80e1e8efa55bf08dadf43504d1074dfae6b58`.

Disposition legend:

- **Keep** — retained with little or no behavioural change.
- **Adapt** — retained UI/IA, data source changed to a KDO contract.
- **Rewrite** — new KDO-backed implementation of the same intent.
- **Disable** — preserved in the catalogue but not mounted; depended on the
  upstream privileged local runtime.

Status legend: `connected` (verified KDO read contract wired), `not_connected`
(mappable, no confirmed contract yet), `disabled` (unsafe/irrelevant runtime).

Every panel is gated by `src/lib/kdo/capabilities.ts` and rendered through
`src/lib/kdo/panel-gate.tsx`. A non-connected panel never mounts upstream code.

| Panel | Disposition | Status | Data source / contract | Permission | Why | Next action |
| --- | --- | --- | --- | --- | --- | --- |
| Overview | Rewrite | connected | KCPG `GET /dashboard/live`, `/system/health`, `/health/deep`, `/command-center/read-model` | Active KCPG session (workspace-bound) | Read-only KDO projection of verified endpoints | Confirm workspace-scoped fields and evidence freshness |
| Monitor | Rewrite | connected | KCPG `GET /system/health`, `/health/deep`, `/command-center/read-model` | Active KCPG session | Read-only KDO health projection | Map KDO service topology and alert contracts |
| Nodes | Adapt | not_connected | KCPG `GET /topology` (endpoint verified, panel schema unmapped) | KCPG role/scope + workspace rule TBD | Node/edge schema not mapped to KDO payload | Map topology node/edge fields |
| Agents | Disable | disabled | Upstream local agent runtime + SQLite | Not available to KDO users | Would bypass Action Kernel governance | Define KDO workforce read model |
| Tasks | Disable | disabled | Upstream local task DB + execution runtime | Not available | Local execution is not KDO-governed | Map KDO workflow/run contracts |
| Chat | Disable | disabled | Upstream local agent sessions | Not available | Executes upstream runtime | Only with a governed conversational contract |
| Sessions | Disable | disabled | Upstream local agent sessions | Not available | Local runtime transcripts | Map to KDO execution ledger |
| Channels | Disable | disabled | Upstream local gateway channels | Not available | Upstream gateway credential store | Map to KDO connector contract |
| Skills | Disable | disabled | Upstream local filesystem registry | Not available | Reads local filesystem | Define KDO tool/skill governance |
| Memory | Disable | disabled | Upstream local memory SQLite/filesystem | Not available | Local runtime storage | Map to KDO knowledge plane |
| Activity | Adapt | not_connected | Upstream local activity DB; no KDO feed contract | TBD | Fabricating a feed is prohibited | Confirm KDO event feed contract |
| Logs | Adapt | not_connected | Upstream local log files; no KDO contract | TBD | No confirmed KDO log endpoint | Confirm KDO observability contract |
| Cost Tracker | Adapt | not_connected | Upstream local cost DB; no KDO contract | TBD | Costs must be real KDO data | Confirm KDO cost/usage contract |
| Token Usage | Adapt | not_connected | Upstream local cost DB; no KDO contract | TBD | Token data must be real KDO data | Confirm KDO cost/usage contract |
| Agent Costs | Adapt | not_connected | Upstream local cost DB; no KDO contract | TBD | Per-agent cost must be real | Confirm KDO cost/usage contract |
| Approvals (`exec-approvals`) | Disable | disabled | Upstream local exec-approval runtime | Not available | KDO approvals must pass Action Kernel/Guardian/KCPG gates | Wire KDO approval/evidence contracts |
| Office | Disable | disabled | Upstream local agent presence | Not available | Would fabricate presence | Only with a real KDO presence contract |
| Cron | Adapt | not_connected | Upstream local scheduler; no KDO contract | TBD | Schedules must be real KDO data | Confirm KDO scheduler contracts |
| Webhooks | Adapt | not_connected | Upstream local webhook store | TBD | No confirmed KDO contract | Confirm KDO webhook/connector contract |
| Alerts | Adapt | not_connected | Upstream local alert rules | TBD | No confirmed KDO contract | Confirm KDO alert/incident contract |
| GitHub | Adapt | not_connected | Upstream local GitHub sync | TBD | KDO has its own connector surface | Map KDO GitHub connector |
| Security | Adapt | not_connected | Upstream local security scan | TBD | KDO Guardian surface not wired | Map KDO Guardian read contracts |
| Users | Adapt | not_connected | Upstream local user store | TBD | KDO identity is authoritative | Map KDO identity read contracts |
| Audit | Adapt | not_connected | Upstream local audit log | TBD | Evidence must come from KDO | Map KDO audit/evidence contracts |
| Gateways | Disable | disabled | Upstream local gateway runtime | Not available | KCPG is KDO's only gateway | Do not expose |
| Gateway Config | Disable | disabled | Upstream local gateway config | Not available | Privileged local config | Do not expose |
| Integrations | Adapt | not_connected | Upstream local provider config | TBD | Secrets must never enter the browser | Map KDO integration status |
| Debug | Disable | disabled | Upstream local diagnostics/filesystem | Not available | Privileged local diagnostics | Do not expose |
| Settings | Disable | disabled | Upstream local settings store | Not available | Not KDO authority | Provide KDO-scoped settings if needed |
| Notifications | Adapt | not_connected | Upstream local notification store | TBD | No confirmed KDO contract | Confirm KDO notification read contract |
| Standup | Disable | disabled | Upstream local agent runtime | Not available | Generated from local runtime | Only with KDO-governed contract |
| History | Adapt | not_connected | Upstream local activity DB | TBD | No confirmed KDO contract | Confirm KDO evidence/history contract |
| Super Admin | Disable | disabled | Upstream local OS provisioning | Not available | Privileged OS/runtime control | Do not expose |

## Honesty rules enforced in code

- Adapter results are `connected | not_connected | unauthorized | error`.
  Only `connected` renders data.
- Null/absent fields render **Unknown**, never `0`.
- The command registry reports a count only when the response actually
  contains a list; otherwise the count is **Unknown**.
- No panel synthesises agent presence, task state, activity, cost, health,
  audit evidence, mission progress, schedules, or approvals.

## Why not delete the disabled panels?

The brief requires preserving the whole navigation/page catalogue initially.
Disabled panels remain reachable so the mapping work is visible and can be
turned on panel-by-panel once a KDO contract and permission model are
confirmed. They are gated, not mounted.
