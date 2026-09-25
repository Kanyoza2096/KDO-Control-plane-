-- V3.16 — workforce economics evidence indexes. No new authority or mutation path.
CREATE INDEX IF NOT EXISTS idx_agent_budgets_workspace_updated ON agent_budgets(workspace_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_worker_runtime_workspace_agent ON agent_worker_runtime(workspace_id, agent_id);
