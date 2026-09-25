-- V3.12 — governed learning by demonstration.
-- Demonstrations are structured evidence, never execution authority.
CREATE TABLE IF NOT EXISTS workforce_demonstrations (
    demonstration_id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    source_type TEXT NOT NULL CHECK (source_type IN ('human','worker')),
    source_actor_id TEXT NOT NULL,
    action_sequence JSONB NOT NULL DEFAULT '[]'::jsonb,
    evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL CHECK (status IN ('CAPTURED','VALIDATION_PENDING','VALIDATED','REJECTED')) DEFAULT 'CAPTURED',
    version TEXT NOT NULL DEFAULT '1',
    fingerprint TEXT NOT NULL,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(workspace_id, fingerprint)
);
CREATE INDEX IF NOT EXISTS idx_workforce_demonstrations_workspace_time
    ON workforce_demonstrations(workspace_id, captured_at DESC);

CREATE TABLE IF NOT EXISTS workforce_skill_candidates (
    skill_candidate_id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL,
    demonstration_id TEXT NOT NULL REFERENCES workforce_demonstrations(demonstration_id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    normalized_procedure JSONB NOT NULL DEFAULT '[]'::jsonb,
    required_capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
    action_contract_fingerprints JSONB NOT NULL DEFAULT '{}'::jsonb,
    risk_level TEXT NOT NULL CHECK (risk_level IN ('low','medium','high','critical','unknown')),
    validation_state TEXT NOT NULL CHECK (validation_state IN ('PENDING','PASS','BLOCKED','UNKNOWN')) DEFAULT 'PENDING',
    governance_state TEXT NOT NULL CHECK (governance_state IN ('NOT_REQUESTED','REVIEW_REQUIRED','APPROVED')) DEFAULT 'NOT_REQUESTED',
    certification_state TEXT NOT NULL CHECK (certification_state IN ('NOT_PROVEN','CERTIFIED','REJECTED')) DEFAULT 'NOT_PROVEN',
    authority_granted BOOLEAN NOT NULL DEFAULT FALSE,
    version TEXT NOT NULL DEFAULT '1',
    fingerprint TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(workspace_id, fingerprint),
    CONSTRAINT workforce_skill_no_authority CHECK (authority_granted = FALSE)
);
CREATE INDEX IF NOT EXISTS idx_workforce_skill_candidates_workspace_time
    ON workforce_skill_candidates(workspace_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_workforce_skill_candidates_workspace_demo
    ON workforce_skill_candidates(workspace_id, demonstration_id);

ALTER TABLE workforce_demonstrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce_skill_candidates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workforce_demonstrations_workspace_select ON workforce_demonstrations;
CREATE POLICY workforce_demonstrations_workspace_select ON workforce_demonstrations FOR SELECT
USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()::text AND accepted_at IS NOT NULL));
DROP POLICY IF EXISTS workforce_skill_candidates_workspace_select ON workforce_skill_candidates;
CREATE POLICY workforce_skill_candidates_workspace_select ON workforce_skill_candidates FOR SELECT
USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()::text AND accepted_at IS NOT NULL));
-- No browser mutation policies. Capture/validation are backend-governed operations.
