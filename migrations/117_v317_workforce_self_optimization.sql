-- V3.17 Workforce Self-Optimization. Candidates are evidence, never authority.
CREATE TABLE IF NOT EXISTS workforce_optimization_candidates (
  candidate_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'CANDIDATE',
  target_agent_id TEXT,
  proposed_change JSONB NOT NULL DEFAULT '{}'::jsonb,
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  simulation_state TEXT NOT NULL DEFAULT 'NOT_RUN',
  simulation_id TEXT,
  governance_state TEXT NOT NULL DEFAULT 'REQUIRED',
  approval_state TEXT NOT NULL DEFAULT 'REQUIRED',
  versioned_change_state TEXT NOT NULL DEFAULT 'NOT_CREATED',
  authority JSONB NOT NULL DEFAULT '{"selection_authority_granted":false,"configuration_mutation_allowed":false,"policy_mutation_allowed":false,"execution_requested":false}'::jsonb,
  fingerprint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (workspace_id, candidate_id)
);
CREATE INDEX IF NOT EXISTS idx_workforce_optimization_workspace_status ON workforce_optimization_candidates(workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_workforce_optimization_workspace_agent ON workforce_optimization_candidates(workspace_id, target_agent_id, created_at DESC);
ALTER TABLE workforce_optimization_candidates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workforce_optimization_candidates_workspace_isolation ON workforce_optimization_candidates;
CREATE POLICY workforce_optimization_candidates_workspace_isolation
  ON workforce_optimization_candidates
  USING (workspace_id = current_setting('request.jwt.claim.workspace_id', true))
  WITH CHECK (workspace_id = current_setting('request.jwt.claim.workspace_id', true));
