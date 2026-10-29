# KCPG Command Registry — Required for KDO 2.25.0

The browser Command Center contains a UX allowlist for these state-changing command identities. **KCPG is the authority** and must advertise each command from `GET /commands` before the browser will dispatch it. An absent command is fail-closed.

| Command | Purpose | Required role | Workspace |
|---|---|---|---|
| `autonomy.pause` | Pause autonomy/scheduling | operator | yes |
| `publish.dry_run` | Non-live publish verification | operator | yes |
| `workflow.toggle` | Toggle workflow scheduling | operator | yes |
| `council.vote.cast` | Record council vote | operator | yes |
| `council.proposal.authorize` | Authorize proposal | owner | yes |
| `council.proposal.quarantine` | Quarantine proposal | owner | yes |
| `guardian.incident.neutralize` | Neutralize security incident | operator | yes |
| `director.subsystem.recalibrate` | Recalibrate Director subsystem | operator | yes |
| `switch.toggle` | Toggle Universal Switch | owner | yes |
| `switch.scram` | Emergency SCRAM | owner | yes |
| `model.optimize` | Request model optimization | operator | yes |
| `credentials.rotate` | Rotate control credential | owner | no |
| `credentials.revoke` | Revoke control credential | owner | no |
| `posts.delete` | Delete post | owner | yes |
| `posts.retry` | Retry failed post as draft | operator | yes |

Every command execution must return a durable transaction containing `transactionId`, `commandId`, `correlationId`, and (for workspace commands) `workspaceId`. Terminal completion requires authoritative verification.

Retries of one operator intent reuse the same `Idempotency-Key`; a new operator intent receives a new key.
