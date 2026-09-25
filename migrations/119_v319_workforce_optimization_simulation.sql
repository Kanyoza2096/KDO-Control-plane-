-- V3.19 authoritative dry-run evidence for workforce optimization proposals.
CREATE TABLE IF NOT EXISTS workforce_optimization_simulations (
  simulation_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  proposal_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  state TEXT NOT NULL,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  fingerprint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (workspace_id, simulation_id)
);
CREATE INDEX IF NOT EXISTS idx_workforce_optimization_sim_workspace_proposal
  ON workforce_optimization_simulations(workspace_id, proposal_id, created_at DESC);
ALTER TABLE workforce_optimization_simulations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workforce_optimization_simulations_workspace_isolation ON workforce_optimization_simulations;
CREATE POLICY workforce_optimization_simulations_workspace_isolation
  ON workforce_optimization_simulations
  USING (workspace_id = current_setting('request.jwt.claim.workspace_id', true))
  WITH CHECK (workspace_id = current_setting('request.jwt.claim.workspace_id', true));
