"""V3.18 — governed optimization lifecycle preparation.

Turns a V3.17 optimization candidate into an immutable change proposal that is
ready for an authoritative simulation/governance system. This module never
executes, approves, mutates worker configuration, grants authority, reserves a
budget, or writes to the Action Outbox.
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from typing import Any

VERSION = "v3.18"


def _fp(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, default=str, separators=(",", ":")).encode()).hexdigest()


class WorkforceOptimizationLifecycleService:
    VERSION = VERSION

    def __init__(self, db: Any):
        if db is None or not callable(getattr(db, "table", None)):
            raise RuntimeError("durable_workforce_optimization_lifecycle_store_required")
        self.db = db

    def lifecycle(self, workspace_id: str, limit: int = 100) -> dict[str, Any]:
        rows = self.db.table("workforce_optimization_change_proposals").select("*").eq("workspace_id", workspace_id).order("created_at", desc=True).limit(min(max(limit, 1), 200)).execute()
        proposals = list(getattr(rows, "data", None) or [])
        candidates = self.db.table("workforce_optimization_candidates").select("candidate_id,status,simulation_state,governance_state,approval_state,versioned_change_state,updated_at").eq("workspace_id", workspace_id).order("updated_at", desc=True).limit(200).execute()
        candidate_rows = list(getattr(candidates, "data", None) or [])
        return {
            "version": self.VERSION,
            "workspace_id": workspace_id,
            "authoritative": True,
            "lifecycle": {
                "candidate": len(candidate_rows),
                "simulation_required": sum(1 for x in candidate_rows if x.get("simulation_state") == "NOT_RUN"),
                "governance_required": sum(1 for x in candidate_rows if x.get("governance_state") == "REQUIRED"),
                "approval_required": sum(1 for x in candidate_rows if x.get("approval_state") == "REQUIRED"),
                "proposals": len(proposals),
            },
            "proposals": proposals,
            "candidate_states": candidate_rows,
            "authority": {
                "approval_granted": False,
                "configuration_mutation_allowed": False,
                "policy_mutation_allowed": False,
                "execution_requested": False,
                "budget_reserved": False,
            },
            "boundary": "Proposal preparation only. Simulation, governance, approval and versioned worker change remain separate authoritative gates.",
        }

    def prepare(self, workspace_id: str, candidate_id: str) -> dict[str, Any]:
        result = self.db.table("workforce_optimization_candidates").select("*").eq("workspace_id", workspace_id).eq("candidate_id", candidate_id).limit(1).execute()
        rows = list(getattr(result, "data", None) or [])
        if not rows:
            raise LookupError("optimization_candidate_not_found")
        candidate = rows[0]
        if candidate.get("workspace_id") != workspace_id:
            raise LookupError("optimization_candidate_not_found")
        if candidate.get("status") not in {"CANDIDATE", "PROPOSAL_READY"}:
            raise ValueError("optimization_candidate_not_prepareable")
        if candidate.get("simulation_state") not in {None, "NOT_RUN"}:
            raise ValueError("simulation_state_must_be_not_run")

        proposed = candidate.get("proposed_change") or {}
        evidence = candidate.get("evidence") or {}
        change_spec = {
            "candidate_id": candidate_id,
            "target_agent_id": candidate.get("target_agent_id"),
            "kind": candidate.get("kind"),
            "proposed_change": proposed,
            "evidence_fingerprint": candidate.get("fingerprint"),
            "causal_claim": evidence.get("causal_claim", "association_only") if isinstance(evidence, dict) else "association_only",
            "simulation_required": True,
            "approval_required": True,
            "configuration_mutation": "forbidden_until_authoritative_gates_complete",
        }
        proposal_id = "woptp_" + _fp({"workspace_id": workspace_id, "change_spec": change_spec})[:24]
        proposal = {
            "proposal_id": proposal_id,
            "workspace_id": workspace_id,
            "candidate_id": candidate_id,
            "state": "PROPOSAL_READY",
            "change_spec": change_spec,
            "simulation_state": "REQUIRED",
            "governance_state": "REQUIRED",
            "approval_state": "REQUIRED",
            "versioned_change_state": "NOT_CREATED",
            "authority": {"approval_granted": False, "configuration_mutation_allowed": False, "policy_mutation_allowed": False, "execution_requested": False, "budget_reserved": False},
            "fingerprint": _fp(change_spec),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        saved = self.db.table("workforce_optimization_change_proposals").upsert(proposal, on_conflict="workspace_id,proposal_id").select("*").execute()
        persisted = list(getattr(saved, "data", None) or [])
        self.db.table("workforce_optimization_candidates").update({"status": "PROPOSAL_READY", "versioned_change_state": "NOT_CREATED", "updated_at": datetime.now(timezone.utc).isoformat()}).eq("workspace_id", workspace_id).eq("candidate_id", candidate_id).execute()
        return {"version": self.VERSION, "workspace_id": workspace_id, "proposal": persisted[0] if persisted else proposal, "authority": proposal["authority"], "next_gate": "simulation"}
