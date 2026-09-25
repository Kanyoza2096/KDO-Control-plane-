-- V3.14 — persistent worker runtime state.
-- Runtime state is observability/lifecycle metadata only. It grants no authority
-- and never replaces the Action Kernel or durable execution plane.
CREATE TABLE IF NOT EXISTS agent_worker_runtime (
    workspace_id TEXT NOT NULL,
    agent_id TEXT NOT NULL,
    runtime_state TEXT NOT NULL DEFAULT 'READY',
    current_run_id TEXT,
    current_objective TEXT,
    checkpoint_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_heartbeat_at TIMESTAMPTZ,
    runtime_fingerprint TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (workspace_id, agent_id)
);
CREATE INDEX IF NOT EXISTS idx_agent_worker_runtime_workspace_heartbeat
    ON agent_worker_runtime(workspace_id, last_heartbeat_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_worker_runtime_workspace_state
    ON agent_worker_runtime(workspace_id, runtime_state, updated_at DESC);
ALTER TABLE agent_worker_runtime ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS agent_worker_runtime_workspace_isolation ON agent_worker_runtime;
CREATE POLICY agent_worker_runtime_workspace_select
    ON agent_worker_runtime FOR SELECT
    USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()::text AND accepted_at IS NOT NULL));
-- No browser INSERT/UPDATE/DELETE policies. Runtime mutation is backend-governed.
