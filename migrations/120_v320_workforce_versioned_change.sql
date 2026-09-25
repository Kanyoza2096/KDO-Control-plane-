-- V3.20 — governed, immutable worker configuration versions.
-- This migration creates the configuration/version boundary only. External
-- execution remains on the existing worker runtime + Action Kernel plane.

ALTER TABLE workforce_optimization_change_proposals
  ADD COLUMN IF NOT EXISTS governance_evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS approval_evidence JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE agent_worker_runtime
  ADD COLUMN IF NOT EXISTS desired_config_version_id TEXT,
  ADD COLUMN IF NOT EXISTS current_config_version_id TEXT;

CREATE TABLE IF NOT EXISTS workforce_worker_config_versions (
  version_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  parent_version_id TEXT,
  proposal_id TEXT,
  candidate_id TEXT,
  state TEXT NOT NULL DEFAULT 'STAGED',
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  config_fingerprint TEXT NOT NULL,
  simulation_id TEXT,
  simulation_fingerprint TEXT,
  approval_id TEXT,
  approval_fingerprint TEXT,
  rollback_of_version_id TEXT,
  provenance JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  activation_requested_at TIMESTAMPTZ,
  activated_at TIMESTAMPTZ,
  superseded_at TIMESTAMPTZ,
  PRIMARY KEY (workspace_id, version_id),
  UNIQUE (workspace_id, agent_id, version_number),
  CHECK (state IN (
    'STAGED',
    'ACTIVATION_REQUESTED',
    'ACTIVE',
    'SUPERSEDED',
    'ROLLED_BACK',
    'FAILED'
  ))
);

CREATE INDEX IF NOT EXISTS idx_workforce_worker_config_versions_agent
  ON workforce_worker_config_versions(workspace_id, agent_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_workforce_worker_config_versions_proposal
  ON workforce_worker_config_versions(workspace_id, proposal_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_workforce_worker_config_versions_state
  ON workforce_worker_config_versions(workspace_id, state, created_at DESC);

ALTER TABLE workforce_worker_config_versions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workforce_worker_config_versions_workspace_isolation ON workforce_worker_config_versions;
CREATE POLICY workforce_worker_config_versions_workspace_isolation
  ON workforce_worker_config_versions
  USING (workspace_id = current_setting('request.jwt.claim.workspace_id', true))
  WITH CHECK (workspace_id = current_setting('request.jwt.claim.workspace_id', true));

-- Configuration content and lineage are immutable. Lifecycle state/timestamps
-- may change through the governed V3.20 service.
CREATE OR REPLACE FUNCTION prevent_worker_config_version_content_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.version_id <> OLD.version_id
     OR NEW.workspace_id <> OLD.workspace_id
     OR NEW.agent_id <> OLD.agent_id
     OR NEW.version_number <> OLD.version_number
     OR COALESCE(NEW.parent_version_id, '') <> COALESCE(OLD.parent_version_id, '')
     OR COALESCE(NEW.proposal_id, '') <> COALESCE(OLD.proposal_id, '')
     OR COALESCE(NEW.candidate_id, '') <> COALESCE(OLD.candidate_id, '')
     OR NEW.config <> OLD.config
     OR NEW.config_fingerprint <> OLD.config_fingerprint
     OR COALESCE(NEW.simulation_id, '') <> COALESCE(OLD.simulation_id, '')
     OR COALESCE(NEW.simulation_fingerprint, '') <> COALESCE(OLD.simulation_fingerprint, '')
     OR COALESCE(NEW.approval_id, '') <> COALESCE(OLD.approval_id, '')
     OR COALESCE(NEW.approval_fingerprint, '') <> COALESCE(OLD.approval_fingerprint, '')
     OR COALESCE(NEW.rollback_of_version_id, '') <> COALESCE(OLD.rollback_of_version_id, '')
     OR NEW.provenance <> OLD.provenance
     OR NEW.created_at <> OLD.created_at
  THEN
    RAISE EXCEPTION 'worker_config_version_content_immutable';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_worker_config_version_content_immutable
  ON workforce_worker_config_versions;
CREATE TRIGGER trg_worker_config_version_content_immutable
BEFORE UPDATE ON workforce_worker_config_versions
FOR EACH ROW
EXECUTE FUNCTION prevent_worker_config_version_content_mutation();
