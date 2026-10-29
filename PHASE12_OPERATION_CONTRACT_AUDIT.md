# Phase 12 — Operation Contract Audit

Generated: 2026-10-14T20:44:56.905750+00:00

> Static AST/manifest analysis only. No application modules were imported and no live operations were executed.

## Summary

- Python manifest routes: 384
- Routes with existing module files: 384
- Routes with static handler evidence: 268
- Missing route modules: 0
- Handler/module parse review items: 116
- Governed commands: 59
- Commands with static Python handler match: 27
- Commands with no exact Python route match: 13
- Action Kernel commands requiring runtime trace: 4

## Route handler review queue

| Method | Path | Module | Handler | Status |
|---|---|---|---|---|
| DELETE | `/api/v1/ai-profiles/{profile_id}` | `api/v1.py` | `delete_ai_profile` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/ai-profiles/{profile_id}` | `api/v1.py` | `update_ai_profile` | HANDLER_NOT_FOUND |
| POST | `/api/v1/ai/chat` | `api/v1.py` | `ai_chat` | HANDLER_NOT_FOUND |
| GET | `/api/v1/ai/config` | `api/v1.py` | `get_ai_config` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/ai/config` | `api/v1.py` | `update_ai_config` | HANDLER_NOT_FOUND |
| POST | `/api/v1/ai/interpret` | `api/v1.py` | `ai_interpret` | HANDLER_NOT_FOUND |
| GET | `/api/v1/ai/persona` | `api/v1.py` | `get_ai_persona` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/ai/persona` | `api/v1.py` | `update_ai_persona` | HANDLER_NOT_FOUND |
| GET | `/api/v1/analytics` | `api/v1.py` | `get_analytics` | HANDLER_NOT_FOUND |
| GET | `/api/v1/analytics/engagement-heatmap` | `api/v1.py` | `analytics_engagement_heatmap` | HANDLER_NOT_FOUND |
| GET | `/api/v1/analytics/performance` | `api/v1.py` | `analytics_performance` | HANDLER_NOT_FOUND |
| GET | `/api/v1/analytics/posts-performance` | `api/v1.py` | `analytics_posts_performance` | HANDLER_NOT_FOUND |
| GET | `/api/v1/analytics/token-usage` | `api/v1.py` | `analytics_token_usage` | HANDLER_NOT_FOUND |
| GET | `/api/v1/audit-logs` | `api/v1.py` | `get_audit_logs` | HANDLER_NOT_FOUND |
| POST | `/api/v1/bot/engage` | `api/v1.py` | `force_engage` | HANDLER_NOT_FOUND |
| POST | `/api/v1/bot/news` | `api/v1.py` | `force_news` | HANDLER_NOT_FOUND |
| POST | `/api/v1/bot/post` | `api/v1.py` | `force_post` | HANDLER_NOT_FOUND |
| GET | `/api/v1/bot/status` | `api/v1.py` | `bot_status` | HANDLER_NOT_FOUND |
| DELETE | `/api/v1/brands/{brand_id}` | `api/v1.py` | `delete_brand` | HANDLER_NOT_FOUND |
| GET | `/api/v1/brands/{brand_id}` | `api/v1.py` | `get_brand` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/brands/{brand_id}` | `api/v1.py` | `update_brand` | HANDLER_NOT_FOUND |
| GET | `/api/v1/brands/{brand_id}/jobs` | `api/v1.py` | `get_brand_jobs` | HANDLER_NOT_FOUND |
| GET | `/api/v1/brands/{brand_id}/knowledge` | `api/v1.py` | `list_knowledge_entries` | HANDLER_NOT_FOUND |
| POST | `/api/v1/brands/{brand_id}/knowledge` | `api/v1.py` | `create_knowledge_entry` | HANDLER_NOT_FOUND |
| POST | `/api/v1/brands/{brand_id}/knowledge/search` | `api/v1.py` | `search_knowledge_entries` | HANDLER_NOT_FOUND |
| GET | `/api/v1/context/me` | `api/v1.py` | `get_context_me` | HANDLER_NOT_FOUND |
| GET | `/api/v1/dashboard/live` | `api/v1.py` | `dashboard_live` | HANDLER_NOT_FOUND |
| GET | `/api/v1/features` | `api/v1.py` | `get_features` | HANDLER_NOT_FOUND |
| POST | `/api/v1/features/toggle` | `api/v1.py` | `toggle_feature` | HANDLER_NOT_FOUND |
| GET | `/api/v1/guardian/issues` | `api/v1.py` | `guardian_issues` | HANDLER_NOT_FOUND |
| POST | `/api/v1/guardian/scan` | `api/v1.py` | `trigger_scan` | HANDLER_NOT_FOUND |
| GET | `/api/v1/guardian/status` | `api/v1.py` | `guardian_status` | HANDLER_NOT_FOUND |
| GET | `/api/v1/health/deep` | `api/v1.py` | `health_deep` | HANDLER_NOT_FOUND |
| POST | `/api/v1/image/generate` | `api/v1.py` | `generate_image_endpoint` | HANDLER_NOT_FOUND |
| GET | `/api/v1/image/status` | `api/v1.py` | `get_image_status` | HANDLER_NOT_FOUND |
| GET | `/api/v1/integrations` | `api/v1.py` | `get_integrations` | HANDLER_NOT_FOUND |
| GET | `/api/v1/jobs/{job_id}` | `api/v1.py` | `get_job_status` | HANDLER_NOT_FOUND |
| GET | `/api/v1/keys` | `api/v1.py` | `list_api_keys` | HANDLER_NOT_FOUND |
| POST | `/api/v1/keys/generate` | `api/v1.py` | `generate_api_key` | HANDLER_NOT_FOUND |
| DELETE | `/api/v1/keys/{key_id}` | `api/v1.py` | `revoke_api_key` | HANDLER_NOT_FOUND |
| GET | `/api/v1/knowledge` | `api/v1.py` | `list_knowledge` | HANDLER_NOT_FOUND |
| POST | `/api/v1/knowledge` | `api/v1.py` | `create_knowledge` | HANDLER_NOT_FOUND |
| DELETE | `/api/v1/knowledge/{knowledge_id}` | `api/v1.py` | `delete_knowledge_entry` | HANDLER_NOT_FOUND |
| GET | `/api/v1/logs/recent` | `api/v1.py` | `logs_recent` | HANDLER_NOT_FOUND |
| GET | `/api/v1/logs/stats` | `api/v1.py` | `logs_stats` | HANDLER_NOT_FOUND |
| GET | `/api/v1/logs/stream` | `api/v1.py` | `logs_stream` | HANDLER_NOT_FOUND |
| GET | `/api/v1/messages` | `api/v1.py` | `get_messages` | HANDLER_NOT_FOUND |
| POST | `/api/v1/messages/reply` | `api/v1.py` | `send_message` | HANDLER_NOT_FOUND |
| GET | `/api/v1/messages/{sender_id}` | `api/v1.py` | `get_conversation` | HANDLER_NOT_FOUND |
| GET | `/api/v1/metrics` | `api/v1.py` | `get_metrics` | HANDLER_NOT_FOUND |
| GET | `/api/v1/metrics/public` | `api/v1.py` | `get_public_metrics` | HANDLER_NOT_FOUND |
| GET | `/api/v1/metrics/query` | `api/v1.py` | `metrics_query` | HANDLER_NOT_FOUND |
| GET | `/api/v1/metrics/resources` | `api/v1.py` | `get_resource_metrics` | HANDLER_NOT_FOUND |
| GET | `/api/v1/monitoring/stats` | `api/v1.py` | `monitoring_stats` | HANDLER_NOT_FOUND |
| GET | `/api/v1/monitoring/stream` | `api/v1.py` | `monitoring_stream` | HANDLER_NOT_FOUND |
| POST | `/api/v1/monitoring/stream-token` | `api/v1.py` | `generate_stream_token` | HANDLER_NOT_FOUND |
| GET | `/api/v1/notifications` | `api/v1.py` | `get_notifications` | HANDLER_NOT_FOUND |
| POST | `/api/v1/notifications/{notif_id}/read` | `api/v1.py` | `mark_notification_read` | HANDLER_NOT_FOUND |
| GET | `/api/v1/persona` | `api/v1.py` | `get_persona` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/persona` | `api/v1.py` | `update_persona` | HANDLER_NOT_FOUND |
| POST | `/api/v1/persona/reset` | `api/v1.py` | `reset_persona` | HANDLER_NOT_FOUND |
| GET | `/api/v1/plugins` | `api/v1.py` | `list_plugins` | HANDLER_NOT_FOUND |
| POST | `/api/v1/plugins/pdf_merger/execute` | `api/v1.py` | `pdf_merger_execute` | HANDLER_NOT_FOUND |
| POST | `/api/v1/plugins/pdf_merger/upload` | `api/v1.py` | `upload_pdfs_for_merger` | HANDLER_NOT_FOUND |
| POST | `/api/v1/plugins/{plugin_name}/execute` | `api/v1.py` | `execute_plugin_command` | HANDLER_NOT_FOUND |
| GET | `/api/v1/posts` | `api/v1.py` | `get_posts` | HANDLER_NOT_FOUND |
| POST | `/api/v1/posts` | `api/v1.py` | `create_post` | HANDLER_NOT_FOUND |
| GET | `/api/v1/rate-limits` | `api/v1.py` | `get_rate_limits` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/rate-limits/config` | `api/v1.py` | `update_rate_limit_config` | HANDLER_NOT_FOUND |
| POST | `/api/v1/rate-limits/unblock` | `api/v1.py` | `unblock_user` | HANDLER_NOT_FOUND |
| GET | `/api/v1/scan` | `api/v1.py` | `get_scan_status` | HANDLER_NOT_FOUND |
| POST | `/api/v1/scan` | `api/v1.py` | `trigger_scan_shortcut` | HANDLER_NOT_FOUND |
| GET | `/api/v1/schedule` | `api/v1.py` | `get_schedule` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/schedule` | `api/v1.py` | `update_schedule` | HANDLER_NOT_FOUND |
| DELETE | `/api/v1/social-accounts/{account_id}` | `api/v1.py` | `delete_social_account` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/social-accounts/{account_id}` | `api/v1.py` | `update_social_account` | HANDLER_NOT_FOUND |
| POST | `/api/v1/social-accounts/{account_id}/health-check` | `api/v1.py` | `health_check_social_account` | HANDLER_NOT_FOUND |
| POST | `/api/v1/social-accounts/{account_id}/verify-publish` | `api/v1.py` | `verify_publish` | HANDLER_NOT_FOUND |
| GET | `/api/v1/status` | `api/v1.py` | `get_status` | HANDLER_NOT_FOUND |
| GET | `/api/v1/system/connectors` | `api/v1.py` | `get_system_connectors` | HANDLER_NOT_FOUND |
| GET | `/api/v1/system/health` | `api/v1.py` | `get_system_health` | HANDLER_NOT_FOUND |
| GET | `/api/v1/tenants` | `api/v1.py` | `get_tenants` | HANDLER_NOT_FOUND |
| POST | `/api/v1/tenants/switch` | `api/v1.py` | `switch_tenant` | HANDLER_NOT_FOUND |
| GET | `/api/v1/traces/recent` | `api/v1.py` | `get_recent_traces` | HANDLER_NOT_FOUND |
| POST | `/api/v1/upload` | `api/v1.py` | `upload_file` | HANDLER_NOT_FOUND |
| GET | `/api/v1/users` | `api/v1.py` | `list_users` | HANDLER_NOT_FOUND |
| POST | `/api/v1/users` | `api/v1.py` | `create_user` | HANDLER_NOT_FOUND |
| DELETE | `/api/v1/users/{user_id}` | `api/v1.py` | `delete_user` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/users/{user_id}` | `api/v1.py` | `update_user` | HANDLER_NOT_FOUND |
| POST | `/api/v1/webhooks/linkedin` | `api/v1.py` | `linkedin_webhook` | HANDLER_NOT_FOUND |
| POST | `/api/v1/webhooks/twitter` | `api/v1.py` | `twitter_webhook` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workflow` | `api/v1.py` | `list_workflows` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workflow/history` | `api/v1.py` | `workflow_history_endpoint` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workflow/pause` | `api/v1.py` | `workflow_pause` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workflow/run` | `api/v1.py` | `run_workflow` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workflow/status` | `api/v1.py` | `workflow_status` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workflow/trigger` | `api/v1.py` | `workflow_trigger` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workflow/{workflow_id}/cancel` | `api/v1.py` | `cancel_workflow` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workflow/{workflow_id}/rollback` | `api/v1.py` | `rollback_workflow` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workspaces` | `api/v1.py` | `list_workspaces` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workspaces` | `api/v1.py` | `create_workspace` | HANDLER_NOT_FOUND |
| DELETE | `/api/v1/workspaces/{workspace_id}` | `api/v1.py` | `delete_workspace` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workspaces/{workspace_id}` | `api/v1.py` | `get_workspace` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/workspaces/{workspace_id}` | `api/v1.py` | `update_workspace` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workspaces/{workspace_id}/ai-profiles` | `api/v1.py` | `list_ai_profiles` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workspaces/{workspace_id}/ai-profiles` | `api/v1.py` | `create_ai_profile` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workspaces/{workspace_id}/brands` | `api/v1.py` | `list_brands` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workspaces/{workspace_id}/brands` | `api/v1.py` | `create_brand` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workspaces/{workspace_id}/knowledge/bulk` | `api/v1.py` | `bulk_create_knowledge` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workspaces/{workspace_id}/social-accounts` | `api/v1.py` | `list_social_accounts` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workspaces/{workspace_id}/social-accounts` | `api/v1.py` | `create_social_account` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workspaces/{workspace_id}/social-accounts/bulk-health-check` | `api/v1.py` | `bulk_health_check` | HANDLER_NOT_FOUND |
| GET | `/api/v1/workspaces/{workspace_id}/users` | `api/v1.py` | `list_workspace_users` | HANDLER_NOT_FOUND |
| POST | `/api/v1/workspaces/{workspace_id}/users` | `api/v1.py` | `add_workspace_user` | HANDLER_NOT_FOUND |
| DELETE | `/api/v1/workspaces/{workspace_id}/users/{user_id}` | `api/v1.py` | `remove_workspace_user` | HANDLER_NOT_FOUND |
| PUT | `/api/v1/workspaces/{workspace_id}/users/{user_id}` | `api/v1.py` | `update_workspace_user` | HANDLER_NOT_FOUND |

## Command mapping review queue

| Command | Risk | Target | Status |
|---|---|---|---|
| `affiliate.optimize_campaign` | medium | `ActionKernel affiliate_optimize_campaign` | ACTION_KERNEL_DISPATCH_REQUIRES_RUNTIME_TRACE |
| `affiliate.pause_product` | high | `ActionKernel affiliate_pause_product` | ACTION_KERNEL_DISPATCH_REQUIRES_RUNTIME_TRACE |
| `affiliate.publish_promotion` | high | `ActionKernel affiliate_publish_promotion` | ACTION_KERNEL_DISPATCH_REQUIRES_RUNTIME_TRACE |
| `ai_profile.create` | medium | `POST /api/v1/workspaces/{workspace_id}/ai-profiles` | ROUTE_MATCH_HANDLER_REVIEW |
| `api_key.generate` | high | `POST /api/v1/keys/generate` | ROUTE_MATCH_HANDLER_REVIEW |
| `api_key.revoke` | high | `DELETE /api/v1/keys/{key_id}` | ROUTE_MATCH_HANDLER_REVIEW |
| `autonomy.pause` | high | `POST /api/v1/workflow/pause` | ROUTE_MATCH_HANDLER_REVIEW |
| `brand.create` | medium | `POST /api/v1/workspaces/{workspace_id}/brands` | ROUTE_MATCH_HANDLER_REVIEW |
| `director.capability.toggle` | high | `POST /director/capabilities/{capability}/toggle` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `director.learning.reset` | high | `POST /director/learning/reset/{capability}` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `director.observe` | medium | `POST /director/observe` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `director.plan` | medium | `POST /director/plan` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `director.start` | high | `POST /director/start` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `director.stop` | high | `POST /director/stop` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `guardian.scan` | medium | `POST /api/v1/guardian/scan` | ROUTE_MATCH_HANDLER_REVIEW |
| `knowledge.create` | medium | `POST /api/v1/knowledge` | ROUTE_MATCH_HANDLER_REVIEW |
| `posts.create_draft` | low | `POST /api/v1/posts` | ROUTE_MATCH_HANDLER_REVIEW |
| `posts.delete` | high | `DELETE /api/v1/posts/{post_id}` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `posts.retry` | medium | `POST /api/v1/posts` | ROUTE_MATCH_HANDLER_REVIEW |
| `publish.execute` | high | `ActionKernel publish_content` | ACTION_KERNEL_DISPATCH_REQUIRES_RUNTIME_TRACE |
| `social_account.create` | high | `POST /api/v1/workspaces/{workspace_id}/social-accounts` | ROUTE_MATCH_HANDLER_REVIEW |
| `social_account.health_check` | medium | `POST /api/v1/social-accounts/{account_id}/health-check` | ROUTE_MATCH_HANDLER_REVIEW |
| `workspace.create` | high | `POST /api/v1/workspaces` | ROUTE_MATCH_HANDLER_REVIEW |
| `ai.chat` | medium | `POST /api/v1/ai/chat` | ROUTE_MATCH_HANDLER_REVIEW |
| `director.task.approve` | high | `POST /director/tasks/{task_id}/approve` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `director.task.reject` | high | `POST /director/tasks/{task_id}/reject` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `image.generate` | medium | `POST /api/v1/image/generate` | ROUTE_MATCH_HANDLER_REVIEW |
| `workflow.trigger` | high | `POST /api/v1/workflow/trigger` | ROUTE_MATCH_HANDLER_REVIEW |
| `workspace.activate` | high | `POST /api/v1/workspace-activation/activate` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `failure.scenario.execute` | high | `POST /api/v1/failure-recovery/scenarios/{scenario_id}/execute` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `failure.run.recover` | medium | `POST /api/v1/failure-recovery/runs/{run_id}/recover` | NO_EXACT_PYTHON_ROUTE_MATCH |
| `failure.run.verify` | low | `POST /api/v1/failure-recovery/runs/{run_id}/verify` | NO_EXACT_PYTHON_ROUTE_MATCH |

## Interpretation

- Static handler evidence confirms only that a Python function definition exists in the manifest-named module; it does not prove router mounting, authorization correctness, persistence, reachability, or successful execution.
- Action Kernel commands without a direct Python path require tracing through KCPG dispatch and ActionIntent verification rather than being treated as missing.
- A missing exact route match may be an alias or governed command mapping; investigate before changing contracts.
- High-risk mutations must remain behind server-side role/scope/workspace checks, approval where required, audit records, and operation-specific verification.
