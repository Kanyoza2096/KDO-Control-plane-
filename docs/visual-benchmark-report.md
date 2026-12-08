# KDO Elite Command Center — Visual Benchmark Report

Status: design research. This report studies interaction patterns. It does not copy assets, layouts, branding or proprietary features.

Verification date: 2026-12-08. Licences were checked against the official GitHub repository metadata and the repository licence files. GitHub licence detection is recorded where it differs from the repository's own terms.

## 1. Verified references

| Product | Official source | Verified licence | Screens and patterns worth learning from | What KDO should adapt, not copy |
| --- | --- | --- | --- | --- |
| Backstage | https://backstage.io/ · https://github.com/backstage/backstage · https://backstage.io/docs/overview/what-is-backstage | Apache-2.0 | Software Catalog with filter sidebar; service/entity page with ownership, dependencies and related resources; plugins marketplace; Software Templates; TechDocs. | Adopt the ownership-and-dependency discipline for the KDO organism graph and module inventory. Show live state only when an authoritative source supplies it; label static architecture. Do not copy the Backstage shell, plugin cards or branding. |
| Coolify | https://coolify.io/ · https://github.com/coollabsio/coolify · https://coolify.io/docs | Apache-2.0 | One dashboard for servers, applications, databases and services; resource status; deployment logs; instant rollback; notifications; team permissions; MCP access for agents. | Adopt the resource hierarchy and deployment-evidence pattern for KDO Integrations and Health. Keep configuration, connection and verified health distinct. Do not copy the Coolify dashboard or service cards. |
| Grafana | https://grafana.com/docs/grafana/latest/dashboards/ · https://grafana.com/docs/grafana/latest/panels-visualizations/ · https://grafana.com/docs/grafana/latest/alerting/ · https://github.com/grafana/grafana | AGPL-3.0 | Dashboards composed of panels in rows/tabs; each panel pairs a query with a visualization; variables; time range; field units and colours; alert rules with current state and a consolidated alert view. | Adopt panel discipline, explicit time ranges, units, thresholds and alert states for KDO Analytics and Health. Use restrained series colours and a clear unknown/no-data state. Do not copy Grafana panel chrome, iconography or default palettes. |
| Langfuse | https://langfuse.com/ · https://langfuse.com/docs · https://github.com/langfuse/langfuse | MIT Expat outside `ee/` directories; enterprise files under a separate licence in `ee/LICENSE`; GitHub detects `NOASSERTION`. | Trace detail with Tree, Graph and Timeline tabs; aggregated versus expanded runs; nested observations; session view across turns; cost, token and latency breakdowns; dashboards; alerts; evals and datasets. | Adopt the trace tree/timeline and session grouping for Director and agent execution evidence. Show cost, tokens and latency only when measured. Do not copy Langfuse trace chrome, charts or enterprise features. |
| Temporal Web UI | https://docs.temporal.io/web-ui · https://github.com/temporalio/ui · https://github.com/temporalio/ui-server | MIT | Workflow execution metadata (start/close/duration, run ID, workflow type, task queue, parent, SDK, state transitions); History views: Timeline, All, Compact, JSON; event detail; event-history download/import. | Adopt multiple history views (timeline, compact, raw evidence) and explicit execution metadata for KDO Mission Control. Keep invalid or missing timestamps last and labelled. Do not copy Temporal's layout or event vocabulary. |
| Windmill | https://www.windmill.dev/ · https://docs.windmill.dev/ · https://github.com/windmill-labs/windmill | AGPLv3 for backend/frontend except enterprise/proprietary code; Apache-2.0 for clients and OpenAPI files; proprietary enterprise features; GitHub detects `NOASSERTION`. | Run list filterable by status, path and time; run detail with inputs, result, logs and memory; flow timeline showing parallel steps, worker wait and run duration; OTEL traces; queue/worker metrics; audit logs. | Adopt the run-detail evidence layout and the flow timeline for KDO execution ledgers and workflows. Distinguish queue wait from execution time. Do not copy Windmill's editor or enterprise features. |
| n8n | https://n8n.io/ · https://docs.n8n.io/ · https://github.com/n8n-io/n8n | Sustainable Use License for non-`.ee` content; enterprise files under the n8n Enterprise License; not an OSI open-source licence. | Visual workflow canvas; execution list; execution detail; re-run a failed step; version history; human-in-the-loop approvals; audit logs and log streaming. | Adopt the execution-detail and failed-step recovery pattern for KDO Scheduler and Workflows. Keep approval and execution separate. Do not copy the n8n canvas, node library or branding. |
| OpenHands | https://docs.openhands.dev/ · https://github.com/OpenHands/OpenHands | MIT | Conversation-based AI engineering workspace; task intake; terminal, browser and file-diff evidence; skills, plugins and MCP; schedules and event automations. | Adopt the task-to-evidence workspace shape for KDO AI Software Engineering: objective, repository context, agent activity, diff/evidence, and explicit PR/merge/deploy controls. Do not copy OpenHands UI assets or agent branding. |

## 2. Cross-product synthesis

The strongest shared pattern is **evidence before decoration**. Every reference product makes the object of work explicit, then exposes state, provenance and the next safe action:

- **Object hierarchy**: Backstage catalog → entity; Coolify project → resource; Grafana dashboard → panel; Langfuse trace → observation; Temporal workflow → event; Windmill run → step; n8n workflow → execution; OpenHands task → conversation/evidence.
- **State is separate from configuration**: Coolify distinguishes a deployed resource from a healthy one; Grafana distinguishes no-data from a healthy series; Temporal distinguishes a running workflow from a completed one; Langfuse distinguishes a trace from a successful evaluation.
- **Timelines are multi-view**: Temporal offers Timeline, All, Compact and JSON; Langfuse offers Tree, Graph and Timeline; Windmill offers a flow timeline. KDO should offer a human timeline and a raw evidence view without inventing events.
- **Recovery is explicit**: n8n re-runs a failed step; Coolify rolls back a deployment; Windmill marks a failure resolved. KDO should expose retry/cancel/rollback only when the governed command exists.
- **Ownership and provenance are first-class**: Backstage ownership, Temporal run metadata, Langfuse trace/session IDs, Windmill audit logs. KDO should show owner, source, observed time, version and evidence links only when supplied.
- **Density is disciplined**: Grafana panels and Backstage entity pages are dense but grouped. KDO should use a compact type scale, clear section hierarchy and restrained borders rather than decorative telemetry.

## 3. What KDO should not copy

- No logos, brand marks, proprietary illustrations, icon sets or marketing copy.
- No exact layouts, colour palettes or component chrome from any reference product.
- No enterprise-only features or assets from Langfuse, Windmill or n8n.
- No fake charts, fake agent activity, fake costs, fake health or decorative telemetry.
- No replacement of KDO's midnight/navy, cyan/turquoise, restrained green, amber and grey identity with a generic light SaaS theme.

## 4. Licence handling rule

This report is design research only. No third-party source code, assets, fonts, icons or artwork were copied into KDO. If a future change proposes reusing code or assets, it must first pass a licence and attribution review for the exact file and version. AGPL-3.0, Sustainable Use and mixed AGPL/proprietary projects require particular care. A permissive licence on one directory does not license the whole repository.
