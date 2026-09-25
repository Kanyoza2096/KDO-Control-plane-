"""V3.17 — evidence-bound workforce self-optimization.

This module turns observed worker performance into durable optimization candidates.
It never changes worker configuration, authority, policy, budgets, skills, or
execution behavior. A candidate is evidence for a future governed change.
"""
from __future__ import annotations

import hashlib
import json
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

VERSION = "v3.17"
MIN_SAMPLES = 3


def _fp(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, default=str, separators=(",", ":")).encode()).hexdigest()


def _json(value: Any, default: Any) -> Any:
    if value is None:
        return default
    if isinstance(value, (dict, list)):
        return value
    try:
        return json.loads(str(value))
    except (TypeError, ValueError, json.JSONDecodeError):
        return default


def _rows(db: Any, table: str, workspace_id: str, limit: int = 500) -> list[dict[str, Any]]:
    query = db.table(table).select("*").eq("workspace_id", workspace_id).limit(limit)
    return list(getattr(query.execute(), "data", None) or [])


def _metric_summary(runs: list[dict[str, Any]], outcomes: list[dict[str, Any]]) -> dict[str, Any]:
    outcome_by_execution: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in outcomes:
        outcome_by_execution[str(row.get("execution_id"))].append(row)

    workers: dict[str, dict[str, Any]] = {}
    for run in runs:
        agent = str(run.get("agent_id") or "unknown")
        if agent == "unknown":
            continue
        item = workers.setdefault(agent, {"agent_id": agent, "runs": 0, "completed": 0, "failed": 0, "outcomes": 0, "successes": 0, "failures": 0, "cost": 0.0, "risk_units": 0.0})
        item["runs"] += 1
        status = str(run.get("status") or "").lower()
        disposition = str(run.get("disposition") or "").lower()
        if status in {"completed", "succeeded", "success", "done"} or disposition in {"completed", "succeeded", "success"}:
            item["completed"] += 1
        if status in {"failed", "error", "dead_lettered", "cancelled"} or disposition in {"failed", "error", "dead_lettered"}:
            item["failed"] += 1
        summary = _json(run.get("result_summary_json"), {})
        if isinstance(summary, dict):
            for key in ("cost", "estimated_cost", "actual_cost"):
                if isinstance(summary.get(key), (int, float)):
                    item["cost"] += max(0.0, float(summary[key])); break
            for key in ("risk_units", "risk"):
                if isinstance(summary.get(key), (int, float)):
                    item["risk_units"] += max(0.0, float(summary[key])); break
        for outcome in outcome_by_execution.get(str(run.get("run_id")), []):
            if outcome.get("observation_type") != "business_outcome":
                continue
            item["outcomes"] += 1
            if outcome.get("business_success") is True:
                item["successes"] += 1
            elif outcome.get("business_success") is False:
                item["failures"] += 1

    for item in workers.values():
        known = item["successes"] + item["failures"]
        item["success_rate"] = round(item["successes"] / known, 6) if known else None
        item["failure_rate"] = round(item["failures"] / known, 6) if known else None
        item["completion_rate"] = round(item["completed"] / item["runs"], 6) if item["runs"] else None
    return {"workers": list(workers.values()), "worker_count": len(workers)}


class WorkforceSelfOptimizationService:
    VERSION = VERSION

    def __init__(self, db: Any):
        if db is None or not callable(getattr(db, "table", None)):
            raise RuntimeError("durable_workforce_optimization_store_required")
        self.db = db

    def evidence(self, workspace_id: str) -> dict[str, Any]:
        runs = _rows(self.db, "agent_autonomous_runs", workspace_id)
        outcomes = _rows(self.db, "business_outcome_observations", workspace_id)
        learning = _rows(self.db, "business_learning_signals", workspace_id)
        metrics = _metric_summary(runs, outcomes)
        return {
            "version": self.VERSION,
            "workspace_id": workspace_id,
            "authoritative": True,
            "metrics": metrics,
            "learning": {
                "count": len(learning),
                "states": self._state_counts(learning),
                "recent": learning[:20],
            },
            "sources": ["agent_autonomous_runs", "business_outcome_observations", "business_learning_signals"],
            "authority": {"selection_authority_granted": False, "configuration_mutation_allowed": False, "policy_mutation_allowed": False, "execution_requested": False},
            "fingerprint": _fp(metrics),
        }

    @staticmethod
    def _state_counts(rows: list[dict[str, Any]]) -> dict[str, int]:
        out: dict[str, int] = {}
        for row in rows:
            state = str(row.get("state") or row.get("learning_state") or "UNKNOWN")
            out[state] = out.get(state, 0) + 1
        return out

    def candidates(self, workspace_id: str, limit: int = 100) -> dict[str, Any]:
        rows = self.db.table("workforce_optimization_candidates").select("*").eq("workspace_id", workspace_id).order("created_at", desc=True).limit(min(max(limit, 1), 200)).execute()
        data = list(getattr(rows, "data", None) or [])
        return {"version": self.VERSION, "workspace_id": workspace_id, "authoritative": True, "candidates": data, "count": len(data), "authority": {"configuration_mutation_allowed": False, "policy_mutation_allowed": False, "execution_requested": False}}

    def generate(self, workspace_id: str) -> dict[str, Any]:
        evidence = self.evidence(workspace_id)
        workers = evidence["metrics"]["workers"]
        generated: list[dict[str, Any]] = []
        if len(workers) >= 2:
            eligible = [w for w in workers if w["runs"] >= MIN_SAMPLES and w["success_rate"] is not None]
            if len(eligible) >= 2:
                eligible.sort(key=lambda x: (-float(x["success_rate"]), -int(x["runs"]), x["agent_id"]))
                top = eligible[0]
                baseline = eligible[1]
                if float(top["success_rate"]) > float(baseline["success_rate"]):
                    material = {"workspace_id": workspace_id, "kind": "worker_strategy", "target_agent_id": top["agent_id"], "baseline_agent_id": baseline["agent_id"], "evidence_fingerprint": evidence["fingerprint"]}
                    generated.append({
                        "candidate_id": "wopt_" + _fp(material)[:24],
                        "workspace_id": workspace_id,
                        "kind": "worker_strategy",
                        "status": "CANDIDATE",
                        "target_agent_id": top["agent_id"],
                        "proposed_change": {"description": "Evaluate whether this worker's observed strategy should be preferred for a bounded workload class.", "target_agent_id": top["agent_id"], "baseline_agent_id": baseline["agent_id"]},
                        "evidence": {"target": top, "baseline": baseline, "sample_requirement": MIN_SAMPLES, "causal_claim": "association_only"},
                        "simulation_state": "NOT_RUN",
                        "governance_state": "REQUIRED",
                        "approval_state": "REQUIRED",
                        "versioned_change_state": "NOT_CREATED",
                        "authority": {"selection_authority_granted": False, "configuration_mutation_allowed": False, "policy_mutation_allowed": False, "execution_requested": False},
                        "fingerprint": _fp(material),
                    })
        if not generated:
            return {"version": self.VERSION, "workspace_id": workspace_id, "generated": [], "reason": "insufficient_or_non_differentiating_evidence", "authority": {"configuration_mutation_allowed": False, "execution_requested": False}}
        persisted = []
        for candidate in generated:
            result = self.db.table("workforce_optimization_candidates").upsert(candidate, on_conflict="workspace_id,candidate_id").select("*").execute()
            persisted.extend(list(getattr(result, "data", None) or []))
        return {"version": self.VERSION, "workspace_id": workspace_id, "generated": persisted, "count": len(persisted), "authority": {"configuration_mutation_allowed": False, "policy_mutation_allowed": False, "execution_requested": False}}
