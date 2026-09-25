-- V3.13 — multi-worker coordination defense-in-depth.
-- Consequential execution remains outside this table and belongs to Action Kernel.
ALTER TABLE agent_coordination_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS agent_coordination_workspace_select ON agent_coordination_requests;
CREATE POLICY agent_coordination_workspace_select ON agent_coordination_requests FOR SELECT
USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()::text AND accepted_at IS NOT NULL));
-- No browser INSERT/UPDATE/DELETE policies. Mutations are backend-governed.
CREATE INDEX IF NOT EXISTS idx_agent_coordination_workspace_status_updated
  ON agent_coordination_requests(workspace_id, status, updated_at DESC);
