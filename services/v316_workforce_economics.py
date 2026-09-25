"""V3.16 — Workforce economics and resource-governance evidence.

This is an advisory/admission surface. It reads durable worker identity, runtime,
certification, skills and budgets and evaluates whether a proposed unit of work
fits currently exposed resource boundaries. It never selects with authority,
reserves a budget, executes an action, changes policy, or calls a provider.
"""
from __future__ import annotations
from typing import Any
import hashlib, json


def _fp(value: Any) -> str:
    raw = json.dumps(value, sort_keys=True, default=str, separators=(",", ":"))
    return hashlib.sha256(raw.encode()).hexdigest()


def _num(row: dict[str, Any], key: str, default: float = 0.0) -> float:
    try:
        value = float(row.get(key, default))
        return value if value == value and value >= 0 else default
    except (TypeError, ValueError):
        return default


def _remaining(row: dict[str, Any], limit_key: str, used_key: str, reserved_key: str) -> float | None:
    raw = row.get(limit_key)
    if raw is None:
        return None
    try:
        return max(0.0, float(raw) - _num(row, used_key) - _num(row, reserved_key))
    except (TypeError, ValueError):
        return None


class WorkforceEconomicsService:
    VERSION = "v3.16"

    def __init__(self, db: Any):
        if db is None or not callable(getattr(db, "table", None)):
            raise RuntimeError("durable_workforce_economics_store_required")
        self.db = db

    def _rows(self, table: str, workspace_id: str, limit: int = 300) -> list[dict[str, Any]]:
        q = self.db.table(table).select("*").eq("workspace_id", workspace_id).limit(limit)
        return list(getattr(q.execute(), "data", None) or [])

    @staticmethod
    def _caps(row: dict[str, Any]) -> set[str]:
        value = row.get("declared_capabilities") or []
        if isinstance(value, str):
            try: value = json.loads(value)
            except Exception: value = [value]
        return {str(x).strip().lower() for x in value if str(x).strip()}

    def _worker_profiles(self, workspace_id: str) -> list[dict[str, Any]]:
        identities = self._rows("agent_identities", workspace_id)
        runtimes = {str(r.get("agent_id")): r for r in self._rows("agent_worker_runtime", workspace_id)}
        budgets = self._rows("agent_budgets", workspace_id)
        skills = self._rows("workforce_skill_candidates", workspace_id)
        certified = {str(s.get("assigned_agent_id")) for s in skills if str(s.get("certification_state")) == "CERTIFIED"}
        budget_by_agent: dict[str, list[dict[str, Any]]] = {}
        for b in budgets: budget_by_agent.setdefault(str(b.get("agent_id")), []).append(b)
        profiles=[]
        for w in identities:
            aid=str(w.get("agent_id")); runtime=runtimes.get(aid) or {}
            bs=budget_by_agent.get(aid, [])
            active=[b for b in bs if str(b.get("status")) == "active"]
            action_remaining=sum(((_remaining(b,"max_actions","used_actions","reserved_actions") or 0) for b in active), 0.0) if any(b.get("max_actions") is not None for b in active) else None
            cost_remaining=sum(((_remaining(b,"max_cost","used_cost","reserved_cost") or 0) for b in active), 0.0) if any(b.get("max_cost") is not None for b in active) else None
            risk_remaining=sum(((_remaining(b,"max_risk_units","used_risk_units","reserved_risk_units") or 0) for b in active), 0.0) if any(b.get("max_risk_units") is not None for b in active) else None
            profiles.append({
                "agent_id": aid, "name": w.get("name") or aid, "status": str(w.get("status") or "unknown"),
                "capabilities": sorted(self._caps(w)), "runtime": runtime,
                "certification": "CERTIFIED" if aid in certified else "NOT_PROVEN",
                "budget_count": len(bs), "active_budget_count": len(active),
                "remaining": {"actions": action_remaining, "cost": cost_remaining, "risk_units": risk_remaining},
                "used": {"actions": sum(_num(b,"used_actions") for b in bs), "cost": sum(_num(b,"used_cost") for b in bs), "risk_units": sum(_num(b,"used_risk_units") for b in bs)},
            })
        return profiles

    def evaluate(self, workspace_id: str, *, capability: str | None = None,
                 estimated_actions: int = 1, estimated_cost: float = 0.0,
                 estimated_risk_units: float = 0.0) -> dict[str, Any]:
        if estimated_actions < 0 or estimated_cost < 0 or estimated_risk_units < 0:
            raise ValueError("resource_estimates_must_be_nonnegative")
        cap=(capability or "").strip().lower()
        profiles=self._worker_profiles(workspace_id)
        candidates=[]
        for p in profiles:
            reasons=[]; gates=[]
            if p["status"] != "active": reasons.append("worker_not_active")
            else: gates.append("identity_active")
            if cap and cap not in p["capabilities"]: reasons.append("capability_not_declared")
            elif cap: gates.append("capability_declared")
            if p["certification"] != "CERTIFIED": reasons.append("worker_certification_not_proven")
            else: gates.append("worker_certified")
            r=p["remaining"]
            if r["actions"] is not None and r["actions"] < estimated_actions: reasons.append("action_budget_insufficient")
            elif r["actions"] is not None: gates.append("action_budget_available")
            if r["cost"] is not None and r["cost"] < estimated_cost: reasons.append("cost_budget_insufficient")
            elif r["cost"] is not None: gates.append("cost_budget_available")
            if r["risk_units"] is not None and r["risk_units"] < estimated_risk_units: reasons.append("risk_budget_insufficient")
            elif r["risk_units"] is not None: gates.append("risk_budget_available")
            candidates.append({**p, "admission": "ADVISORY_ELIGIBLE" if not reasons else "BLOCKED", "reasons": reasons, "gates": gates})
        return {
            "version": self.VERSION, "workspace_id": workspace_id, "authoritative": True,
            "request": {"capability": cap or None, "estimated_actions": estimated_actions, "estimated_cost": estimated_cost, "estimated_risk_units": estimated_risk_units},
            "workers": candidates, "count": len(candidates),
            "authority": {"selection_authority_granted": False, "budget_reserved": False, "execution_requested": False, "policy_mutation_allowed": False},
            "fingerprint": _fp(candidates),
            "boundary": "Admission evidence only. Final execution still requires current governance, Action Kernel, durable reservation and reconciliation."
        }

    def overview(self, workspace_id: str) -> dict[str, Any]:
        profiles=self._worker_profiles(workspace_id)
        return {"version": self.VERSION, "workspace_id": workspace_id, "authoritative": True, "workers": profiles, "count": len(profiles),
                "summary": {"active": sum(p["status"]=="active" for p in profiles), "certified": sum(p["certification"]=="CERTIFIED" for p in profiles), "with_active_budget": sum(p["active_budget_count"]>0 for p in profiles),
                             "budgeted_cost_remaining": sum((p["remaining"]["cost"] or 0) for p in profiles), "budgeted_actions_remaining": sum((p["remaining"]["actions"] or 0) for p in profiles)},
                "authority": {"selection_authority_granted": False, "budget_reserved": False, "execution_requested": False},
                "fingerprint": _fp(profiles)}
