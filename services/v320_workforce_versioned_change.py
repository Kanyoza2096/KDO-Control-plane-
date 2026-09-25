"""V3.20 — governed, versioned workforce configuration changes.

V3.20 is the mutation boundary after V3.19 simulation and external governance.
It creates immutable configuration snapshots, stages an approved version,
requests activation through the existing worker runtime boundary, observes
runtime reconciliation, and supports governed rollback.

It does NOT execute provider actions, write Action Outbox records, approve
proposals, bypass governance, or create a second execution architecture.
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from typing import Any

VERSION = "v3.20"
APPROVED = {"APPROVED", "approved", "PASS", "PASSED"}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _fp(value: Any) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, default=str, separators=(",", ":")).encode()
    ).hexdigest()


def _rows(db: Any, table: str, workspace_id: str, limit: int = 200) -> list[dict[str, Any]]:
    result = (
        db.table(table)
        .select("*")
        .eq("workspace_id", workspace_id)
        .limit(limit)
        .execute()
    )
    return list(getattr(result, "data", None) or [])


class WorkforceVersionedChangeService:
    VERSION = VERSION

    def __init__(self, db: Any):
        if db is None or not callable(getattr(db, "table", None)):
            raise RuntimeError("durable_workforce_versioned_change_store_required")
        self.db = db

    def _one(self, table: str, workspace_id: str, key: str, value: str) -> dict[str, Any] | None:
        result = (
            self.db.table(table)
            .select("*")
            .eq("workspace_id", workspace_id)
            .eq(key, value)
            .limit(1)
            .execute()
        )
        rows = list(getattr(result, "data", None) or [])
        return rows[0] if rows else None

    def _proposal(self, workspace_id: str, proposal_id: str) -> dict[str, Any]:
        proposal = self._one(
            "workforce_optimization_change_proposals",
            workspace_id,
            "proposal_id",
            proposal_id,
        )
        if not proposal:
            raise LookupError("optimization_proposal_not_found")
        return proposal

    def _latest_simulation(self, workspace_id: str, proposal_id: str) -> dict[str, Any] | None:
        result = (
            self.db.table("workforce_optimization_simulations")
            .select("*")
            .eq("workspace_id", workspace_id)
            .eq("proposal_id", proposal_id)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        rows = list(getattr(result, "data", None) or [])
        return rows[0] if rows else None

    @staticmethod
    def _approval_evidence(proposal: dict[str, Any]) -> dict[str, Any]:
        raw = proposal.get("approval_evidence")
        if isinstance(raw, dict):
            return raw
        return {}

    def _assert_approved(self, workspace_id: str, proposal: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
        if proposal.get("workspace_id") != workspace_id:
            raise LookupError("optimization_proposal_not_found")

        if str(proposal.get("simulation_state")) != "READY_FOR_GOVERNANCE":
            raise ValueError("authoritative_simulation_not_ready")

        if str(proposal.get("governance_state")).upper() not in APPROVED:
            raise ValueError("governance_approval_not_recorded")

        if str(proposal.get("approval_state")).upper() not in APPROVED:
            raise ValueError("human_or_council_approval_not_recorded")

        approval = self._approval_evidence(proposal)
        if str(approval.get("decision") or approval.get("status") or "").upper() not in APPROVED:
            raise ValueError("approval_evidence_not_proven")
        if not str(approval.get("approval_id") or "").strip():
            raise ValueError("approval_evidence_id_missing")
        if not str(approval.get("actor") or approval.get("authority") or "").strip():
            raise ValueError("approval_authority_missing")

        simulation = self._latest_simulation(workspace_id, str(proposal["proposal_id"]))
        if not simulation or str(simulation.get("state")) != "READY_FOR_GOVERNANCE":
            raise ValueError("latest_authoritative_simulation_not_ready")

        expected = str(proposal.get("fingerprint") or "")
        simulation_snapshot = simulation.get("snapshot") if isinstance(simulation.get("snapshot"), dict) else {}
        if str(simulation_snapshot.get("proposal_fingerprint") or "") != expected:
            raise ValueError("simulation_provenance_mismatch")

        return approval, simulation

    def versions(self, workspace_id: str, agent_id: str | None = None, limit: int = 100) -> dict[str, Any]:
        q = (
            self.db.table("workforce_worker_config_versions")
            .select("*")
            .eq("workspace_id", workspace_id)
        )
        if agent_id:
            q = q.eq("agent_id", agent_id)
        result = q.order("version_number", desc=True).limit(min(max(limit, 1), 200)).execute()
        rows = list(getattr(result, "data", None) or [])
        return {
            "version": self.VERSION,
            "workspace_id": workspace_id,
            "versions": rows,
            "count": len(rows),
            "authority": {"configuration_mutation_allowed": False, "execution_requested": False},
        }

    def stage(self, workspace_id: str, proposal_id: str) -> dict[str, Any]:
        proposal = self._proposal(workspace_id, proposal_id)
        approval, simulation = self._assert_approved(workspace_id, proposal)

        existing = (
            self.db.table("workforce_worker_config_versions")
            .select("*")
            .eq("workspace_id", workspace_id)
            .eq("proposal_id", proposal_id)
            .limit(1)
            .execute()
        )
        existing_rows = list(getattr(existing, "data", None) or [])
        if existing_rows:
            return self._result(workspace_id, existing_rows[0], "already_staged")

        spec = proposal.get("change_spec") or {}
        agent_id = str(spec.get("target_agent_id") or "").strip()
        if not agent_id:
            raise ValueError("versioned_change_target_worker_missing")

        worker = self._one("agent_identities", workspace_id, "agent_id", agent_id)
        if not worker or str(worker.get("status")) != "active":
            raise ValueError("target_worker_not_active")

        previous_result = (
            self.db.table("workforce_worker_config_versions")
            .select("*")
            .eq("workspace_id", workspace_id)
            .eq("agent_id", agent_id)
            .order("version_number", desc=True)
            .limit(1)
            .execute()
        )
        previous = list(getattr(previous_result, "data", None) or [])
        parent = previous[0] if previous else None
        next_number = int(parent.get("version_number", 0)) + 1 if parent else 1

        config = spec.get("proposed_change") or {}
        version_material = {
            "workspace_id": workspace_id,
            "agent_id": agent_id,
            "version_number": next_number,
            "parent_version_id": parent.get("version_id") if parent else None,
            "proposal_id": proposal_id,
            "config": config,
            "simulation_id": simulation.get("simulation_id"),
            "simulation_fingerprint": simulation.get("fingerprint"),
            "approval_id": approval.get("approval_id"),
        }
        version_id = "wcfg_" + _fp(version_material)[:24]
        row = {
            "version_id": version_id,
            "workspace_id": workspace_id,
            "agent_id": agent_id,
            "version_number": next_number,
            "parent_version_id": parent.get("version_id") if parent else None,
            "proposal_id": proposal_id,
            "candidate_id": proposal.get("candidate_id"),
            "state": "STAGED",
            "config": config,
            "config_fingerprint": _fp(config),
            "simulation_id": simulation.get("simulation_id"),
            "simulation_fingerprint": simulation.get("fingerprint"),
            "approval_id": approval.get("approval_id"),
            "approval_fingerprint": _fp(approval),
            "rollback_of_version_id": None,
            "provenance": {
                "proposal_fingerprint": proposal.get("fingerprint"),
                "simulation_fingerprint": simulation.get("fingerprint"),
                "approval_evidence": approval,
                "created_from": "V3.19_READY_FOR_GOVERNANCE",
            },
            "created_at": _now(),
        }
        saved = (
            self.db.table("workforce_worker_config_versions")
            .upsert(row, on_conflict="workspace_id,version_id")
            .select("*")
            .execute()
        )
        persisted = list(getattr(saved, "data", None) or [])
        version = persisted[0] if persisted else row
        self.db.table("workforce_optimization_change_proposals").update({
            "versioned_change_state": "STAGED",
            "state": "VERSION_STAGED",
            "updated_at": _now(),
        }).eq("workspace_id", workspace_id).eq("proposal_id", proposal_id).execute()
        return self._result(workspace_id, version, "staged")

    def activate(self, workspace_id: str, version_id: str) -> dict[str, Any]:
        version = self._one("workforce_worker_config_versions", workspace_id, "version_id", version_id)
        if not version:
            raise LookupError("worker_config_version_not_found")
        if str(version.get("state")) not in {"STAGED", "ACTIVATION_REQUESTED"}:
            if str(version.get("state")) == "ACTIVE":
                return self._result(workspace_id, version, "already_active")
            raise ValueError("worker_config_version_not_activatable")

        proposal = self._proposal(workspace_id, str(version.get("proposal_id")))
        self._assert_approved(workspace_id, proposal)

        runtime = self._one("agent_worker_runtime", workspace_id, "agent_id", str(version["agent_id"]))
        if not runtime:
            raise ValueError("persistent_worker_runtime_missing")

        self.db.table("workforce_worker_config_versions").update({
            "state": "ACTIVATION_REQUESTED",
            "activation_requested_at": _now(),
        }).eq("workspace_id", workspace_id).eq("version_id", version_id).execute()

        # This is desired-state publication to the existing runtime plane.
        # The worker/runtime remains responsible for reporting current_config_version_id.
        self.db.table("agent_worker_runtime").update({
            "desired_config_version_id": version_id,
            "updated_at": _now(),
        }).eq("workspace_id", workspace_id).eq("agent_id", str(version["agent_id"])).execute()

        self.db.table("workforce_optimization_change_proposals").update({
            "versioned_change_state": "ACTIVATION_REQUESTED",
            "state": "ACTIVATION_REQUESTED",
            "updated_at": _now(),
        }).eq("workspace_id", workspace_id).eq("proposal_id", str(version["proposal_id"])).execute()

        version["state"] = "ACTIVATION_REQUESTED"
        return self._result(workspace_id, version, "activation_requested")

    def reconcile(self, workspace_id: str, agent_id: str) -> dict[str, Any]:
        runtime = self._one("agent_worker_runtime", workspace_id, "agent_id", agent_id)
        if not runtime:
            raise LookupError("persistent_worker_runtime_missing")

        desired = str(runtime.get("desired_config_version_id") or "")
        current = str(runtime.get("current_config_version_id") or "")
        version = self._one("workforce_worker_config_versions", workspace_id, "version_id", desired) if desired else None

        state = "RECONCILED" if desired and current and desired == current else "DRIFTED"
        if not desired:
            state = "NO_DESIRED_VERSION"
        if version and state == "RECONCILED" and str(version.get("state")) == "ACTIVATION_REQUESTED":
            self.db.table("workforce_worker_config_versions").update({
                "state": "ACTIVE",
                "activated_at": _now(),
            }).eq("workspace_id", workspace_id).eq("version_id", desired).execute()
            self.db.table("workforce_worker_config_versions").update({
                "state": "SUPERSEDED",
                "superseded_at": _now(),
            }).eq("workspace_id", workspace_id).eq("agent_id", agent_id).neq("version_id", desired).eq("state", "ACTIVE").execute()
            version["state"] = "ACTIVE"

        return {
            "version": self.VERSION,
            "workspace_id": workspace_id,
            "agent_id": agent_id,
            "desired_config_version_id": desired or None,
            "current_config_version_id": current or None,
            "reconciliation": state,
            "config_version": version,
            "authority": {"configuration_mutation_allowed": False, "execution_requested": False},
            "boundary": "Observation/reconciliation only; runtime current-version evidence must come from the worker runtime.",
        }

    def certify(self, workspace_id: str, version_id: str) -> dict[str, Any]:
        version = self._one("workforce_worker_config_versions", workspace_id, "version_id", version_id)
        if not version:
            raise LookupError("worker_config_version_not_found")
        runtime = self._one("agent_worker_runtime", workspace_id, "agent_id", str(version["agent_id"]))
        checks = [
            {"gate": "version_active", "state": "PASS" if str(version.get("state")) == "ACTIVE" else "NOT_PROVEN"},
            {"gate": "runtime_current_version", "state": "PASS" if runtime and str(runtime.get("current_config_version_id")) == version_id else "NOT_PROVEN"},
            {"gate": "desired_current_alignment", "state": "PASS" if runtime and str(runtime.get("desired_config_version_id")) == version_id and str(runtime.get("current_config_version_id")) == version_id else "NOT_PROVEN"},
        ]
        certification = "CERTIFIED" if all(x["state"] == "PASS" for x in checks) else "NOT_PROVEN"
        return {
            "version": self.VERSION,
            "workspace_id": workspace_id,
            "version_id": version_id,
            "agent_id": version["agent_id"],
            "certification": certification,
            "checks": checks,
            "provenance": {
                "proposal_id": version.get("proposal_id"),
                "simulation_id": version.get("simulation_id"),
                "approval_id": version.get("approval_id"),
                "config_fingerprint": version.get("config_fingerprint"),
            },
            "authority": {"promotion_allowed": False, "execution_requested": False},
        }

    def rollback(self, workspace_id: str, version_id: str, approval_evidence: dict[str, Any]) -> dict[str, Any]:
        target = self._one("workforce_worker_config_versions", workspace_id, "version_id", version_id)
        if not target:
            raise LookupError("worker_config_version_not_found")
        if not str(target.get("parent_version_id") or ""):
            raise ValueError("rollback_target_not_available")

        governance_evidence = approval_evidence.get("governance_evidence")
        human_approval = approval_evidence.get("approval_evidence")
        if not isinstance(governance_evidence, dict) or not isinstance(human_approval, dict):
            raise ValueError("rollback_governance_and_approval_evidence_required")
        governance_decision = str(governance_evidence.get("decision") or governance_evidence.get("status") or "").upper()
        approval_decision = str(human_approval.get("decision") or human_approval.get("status") or "").upper()
        if governance_decision not in APPROVED or not str(governance_evidence.get("decision_id") or governance_evidence.get("approval_id") or ""):
            raise ValueError("rollback_governance_evidence_not_proven")
        if approval_decision not in APPROVED or not str(human_approval.get("approval_id") or ""):
            raise ValueError("rollback_approval_evidence_not_proven")

        existing = (
            self.db.table("workforce_worker_config_versions")
            .select("*")
            .eq("workspace_id", workspace_id)
            .eq("rollback_of_version_id", version_id)
            .limit(1)
            .execute()
        )
        rows = list(getattr(existing, "data", None) or [])
        if rows:
            return self._result(workspace_id, rows[0], "rollback_already_staged")

        parent = self._one("workforce_worker_config_versions", workspace_id, "version_id", str(target["parent_version_id"]))
        if not parent:
            raise ValueError("rollback_parent_version_missing")

        latest_result = (
            self.db.table("workforce_worker_config_versions")
            .select("*").eq("workspace_id", workspace_id).eq("agent_id", target["agent_id"])
            .order("version_number", desc=True).limit(1).execute()
        )
        latest = list(getattr(latest_result, "data", None) or [])
        next_number = int(latest[0].get("version_number", 0)) + 1 if latest else int(target["version_number"]) + 1
        material = {
            "workspace_id": workspace_id, "agent_id": target["agent_id"],
            "version_number": next_number, "parent_version_id": target["version_id"],
            "rollback_to": parent["version_id"], "approval_id": human_approval["approval_id"],
            "config": parent.get("config") or {},
        }
        rollback_id = "wcfg_" + _fp(material)[:24]
        row = {
            "version_id": rollback_id, "workspace_id": workspace_id, "agent_id": target["agent_id"],
            "version_number": next_number, "parent_version_id": target["version_id"],
            "proposal_id": target.get("proposal_id"), "candidate_id": target.get("candidate_id"),
            "state": "STAGED", "config": parent.get("config") or {},
            "config_fingerprint": parent.get("config_fingerprint") or _fp(parent.get("config") or {}),
            "simulation_id": None, "simulation_fingerprint": None,
            "approval_id": human_approval["approval_id"], "approval_fingerprint": _fp(approval_evidence),
            "rollback_of_version_id": version_id,
            "provenance": {
                "change_type": "GOVERNED_ROLLBACK",
                "rollback_target": version_id,
                "rollback_destination": parent["version_id"],
                "approval_evidence": approval_evidence,
            },
            "created_at": _now(),
        }
        saved = self.db.table("workforce_worker_config_versions").upsert(row, on_conflict="workspace_id,version_id").select("*").execute()
        persisted = list(getattr(saved, "data", None) or [])
        return self._result(workspace_id, persisted[0] if persisted else row, "rollback_staged")

    @staticmethod
    def _result(workspace_id: str, version: dict[str, Any], action: str) -> dict[str, Any]:
        return {
            "version": VERSION,
            "workspace_id": workspace_id,
            "action": action,
            "config_version": version,
            "authority": {
                "approval_granted": True,
                "configuration_mutation_allowed": action in {"staged", "activation_requested", "rollback_staged"},
                "execution_requested": False,
                "provider_called": False,
                "action_outbox_written": False,
            },
            "boundary": "V3.20 changes governed worker desired configuration only. It does not execute external actions or create a parallel execution plane.",
        }
