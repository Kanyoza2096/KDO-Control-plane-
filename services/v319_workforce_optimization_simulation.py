"""V3.19 — authoritative simulation/preflight for workforce optimization changes.

This is a dry-run evidence boundary. It evaluates a prepared optimization
proposal against durable worker identity, runtime, certification, economics,
and the canonical Action Kernel contract catalog when a consequential action is
specified. It never mutates worker configuration, policy, budgets, outbox, or
providers and never grants approval/authority.
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from typing import Any

VERSION = "v3.19"


def _fp(value: Any) -> str:
    raw = json.dumps(value, sort_keys=True, default=str, separators=(",", ":"))
    return hashlib.sha256(raw.encode()).hexdigest()


class WorkforceOptimizationSimulationService:
    VERSION = VERSION

    def __init__(self, db: Any):
        if db is None or not callable(getattr(db, "table", None)):
            raise RuntimeError("durable_workforce_optimization_simulation_store_required")
        self.db = db

    def _one(self, table: str, workspace_id: str, key: str, value: str) -> dict[str, Any] | None:
        result = self.db.table(table).select("*").eq("workspace_id", workspace_id).eq(key, value).limit(1).execute()
        rows = list(getattr(result, "data", None) or [])
        return rows[0] if rows else None

    def simulate(self, workspace_id: str, proposal_id: str) -> dict[str, Any]:
        proposal = self._one("workforce_optimization_change_proposals", workspace_id, "proposal_id", proposal_id)
        if not proposal:
            raise LookupError("optimization_proposal_not_found")
        if proposal.get("workspace_id") != workspace_id:
            raise LookupError("optimization_proposal_not_found")
        if proposal.get("state") not in {"PROPOSAL_READY", "SIMULATION_BLOCKED", "SIMULATION_COMPLETE"}:
            raise ValueError("optimization_proposal_not_simulatable")

        spec = proposal.get("change_spec") or {}
        target = str(spec.get("target_agent_id") or "").strip()
        candidate_id = str(proposal.get("candidate_id") or "")
        candidate = self._one("workforce_optimization_candidates", workspace_id, "candidate_id", candidate_id)
        if not candidate:
            raise LookupError("optimization_candidate_not_found")

        evidence: list[dict[str, Any]] = []
        worker = self._one("agent_identities", workspace_id, "agent_id", target) if target else None
        runtime = self._one("agent_worker_runtime", workspace_id, "agent_id", target) if target else None
        skills_result = self.db.table("workforce_skill_candidates").select("*").eq("workspace_id", workspace_id).limit(500).execute()
        skills = [x for x in (getattr(skills_result, "data", None) or []) if str(x.get("assigned_agent_id") or "") == target]
        budgets_result = self.db.table("agent_budgets").select("*").eq("workspace_id", workspace_id).eq("agent_id", target).limit(100).execute() if target else None
        budgets = list(getattr(budgets_result, "data", None) or []) if budgets_result else []

        if worker and str(worker.get("status")) == "active":
            evidence.append({"gate": "worker_identity", "state": "PASS", "detail": "target worker is active in the workspace"})
        else:
            evidence.append({"gate": "worker_identity", "state": "BLOCKED", "detail": "target worker is missing or inactive"})

        if runtime:
            evidence.append({"gate": "persistent_runtime", "state": "PASS", "detail": "persistent runtime record is present"})
        else:
            evidence.append({"gate": "persistent_runtime", "state": "UNKNOWN", "detail": "persistent runtime evidence is not exposed"})

        certified = any(str(s.get("certification_state")) == "CERTIFIED" for s in skills)
        evidence.append({"gate": "worker_certification", "state": "PASS" if certified else "BLOCKED", "detail": "certified skill evidence is present" if certified else "worker certification is not proven"})

        active_budgets = [b for b in budgets if str(b.get("status")) == "active"]
        evidence.append({"gate": "resource_boundary", "state": "PASS" if active_budgets else "UNKNOWN", "detail": "active budget evidence is present" if active_budgets else "no active worker budget is exposed; simulation does not reserve resources"})

        proposed = spec.get("proposed_change") or {}
        action_type = str(proposed.get("action_type") or "").strip()
        action_contract = None
        if action_type:
            try:
                from services.action_kernel import build_default_action_kernel
                kernel = build_default_action_kernel(db=self.db)
                action_contract = kernel._contracts.get(action_type)
            except Exception as exc:
                evidence.append({"gate": "action_kernel_contract", "state": "UNKNOWN", "detail": f"canonical Action Kernel contract could not be inspected: {str(exc)[:160]}"})
            if action_contract:
                evidence.append({"gate": "action_kernel_contract", "state": "PASS", "detail": f"canonical contract {action_type} is exposed with risk={action_contract.risk_level}"})
            else:
                evidence.append({"gate": "action_kernel_contract", "state": "BLOCKED", "detail": "proposed consequential action is not registered in the canonical Action Kernel"})
        else:
            evidence.append({"gate": "action_kernel_contract", "state": "NOT_APPLICABLE", "detail": "worker-strategy change has no direct external action; any later consequential action must still use Action Kernel"})

        causal_claim = str(spec.get("causal_claim") or "association_only")
        if causal_claim != "association_only":
            evidence.append({"gate": "causal_claim", "state": "BLOCKED", "detail": "optimization simulation does not establish causality"})
        else:
            evidence.append({"gate": "causal_claim", "state": "PASS", "detail": "proposal is explicitly association-only"})

        blocking = [x for x in evidence if x["state"] == "BLOCKED"]
        unknown = [x for x in evidence if x["state"] == "UNKNOWN"]
        decision = "BLOCKED" if blocking else ("UNKNOWN" if unknown else "READY_FOR_GOVERNANCE")
        plan = [
            "validate target worker identity",
            "validate persistent runtime and certification evidence",
            "validate resource boundary without reservation",
            "validate canonical Action Kernel contract when a consequential action is proposed",
            "preserve association-only attribution",
            "require separate governance and human/council approval before any versioned mutation",
        ]
        snapshot = {
            "proposal_id": proposal_id,
            "candidate_id": candidate_id,
            "workspace_id": workspace_id,
            "proposal_fingerprint": proposal.get("fingerprint"),
            "change_spec": spec,
            "evidence": evidence,
            "decision": decision,
            "plan": plan,
        }
        simulation_id = "woptsim_" + _fp(snapshot)[:24]
        row = {
            "simulation_id": simulation_id,
            "workspace_id": workspace_id,
            "proposal_id": proposal_id,
            "candidate_id": candidate_id,
            "state": decision,
            "snapshot": snapshot,
            "evidence": evidence,
            "fingerprint": _fp(snapshot),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        saved = self.db.table("workforce_optimization_simulations").upsert(row, on_conflict="workspace_id,simulation_id").select("*").execute()
        persisted = list(getattr(saved, "data", None) or [])
        self.db.table("workforce_optimization_change_proposals").update({
            "state": "SIMULATION_COMPLETE" if decision != "BLOCKED" else "SIMULATION_BLOCKED",
            "simulation_state": decision,
            "simulation_id": simulation_id,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }).eq("workspace_id", workspace_id).eq("proposal_id", proposal_id).execute()
        self.db.table("workforce_optimization_candidates").update({
            "simulation_state": decision,
            "simulation_id": simulation_id,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }).eq("workspace_id", workspace_id).eq("candidate_id", candidate_id).execute()
        return {
            "version": self.VERSION,
            "workspace_id": workspace_id,
            "simulation": persisted[0] if persisted else row,
            "decision": decision,
            "next_gate": "governance" if decision == "READY_FOR_GOVERNANCE" else "evidence_repair",
            "authority": {"approval_granted": False, "configuration_mutation_allowed": False, "policy_mutation_allowed": False, "execution_requested": False, "budget_reserved": False},
            "boundary": "Simulation only. No worker mutation, policy mutation, budget reservation, Action Outbox write, provider call, approval, or causal conclusion is performed.",
        }
