-- V3.18 — immutable optimization proposal preparation. No execution authority.
CREATE TABLE IF NOT EXISTS workforce_optimization_change_proposals (
  proposal_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'PROPOSAL_READY',
  change_spec JSONB NOT NULL DEFAULT '{}'::jsonb,
  simulation_state TEXT NOT NULL DEFAULT 'REQUIRED',
  governance_state TEXT NOT NULL DEFAULT 'REQUIRED',
  approval_state TEXT NOT NULL DEFAULT 'REQUIRED',
  versioned_change_state TEXT NOT NULL DEFAULT 'NOT_CREATED',
  authority JSONB NOT NULL DEFAULT '{"approval_granted":false,"configuration_mutation_allowed":false,"policy_mutation_allowed":false,"execution_requested":false,"budget_reserved":false}'::jsonb,
  fingerprint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (workspace_id, proposal_id)
);
CREATE INDEX IF NOT EXISTS idx_workforce_optimization_proposals_workspace_candidate ON workforce_optimization_change_proposals(workspace_id, candidate_id, created_at DESC);
ALTER TABLE workforce_optimization_change_proposals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workforce_optimization_change_proposals_workspace_isolation ON workforce_optimization_change_proposals;
CREATE POLICY workforce_optimization_change_proposals_workspace_isolation
  ON workforce_optimization_change_proposals
  USING (workspace_id = current_setting('request.jwt.claim.workspace_id', true))
  WITH CHECK (workspace_id = current_setting('request.jwt.claim.workspace_id', true));
