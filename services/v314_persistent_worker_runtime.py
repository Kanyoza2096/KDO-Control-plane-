"""V3.14 — persistent governed worker runtime.

This layer persists worker runtime identity/heartbeat/checkpoint metadata. It is
observability and lifecycle state only: it never grants authority and never
executes a business action. Consequential work remains on the existing
workforce governance -> Action Kernel -> durable execution path.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Mapping, Optional
import hashlib
import json


class WorkerRuntimeBlock(ValueError):
    pass


@dataclass(frozen=True)
class WorkerRuntimeSnapshot:
    workspace_id: str
    agent_id: str
    runtime_state: str
    health: str
    last_heartbeat_at: Optional[str]
    current_run_id: Optional[str]
    current_objective: Optional[str]
    checkpoint: Mapping[str, Any]
    active_runs: int
    authority_granted: bool = False
    execution_requested: bool = False
    authoritative: bool = True


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _parse_dt(value: Any) -> Optional[datetime]:
    if not value:
        return None
    try:
        raw = str(value).replace("Z", "+00:00")
        dt = datetime.fromisoformat(raw)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        return None


def _health(last_heartbeat_at: Any, runtime_state: str) -> str:
    if runtime_state in {"retired", "suspended"}:
        return runtime_state.upper()
    dt = _parse_dt(last_heartbeat_at)
    if dt is None:
        return "UNKNOWN"
    age = max(0.0, (_now() - dt).total_seconds())
    if age <= 90:
        return "HEALTHY"
    if age <= 300:
        return "DEGRADED"
    if age <= 900:
        return "STALE"
    return "OFFLINE"


def _fingerprint(payload: Mapping[str, Any]) -> str:
    raw = json.dumps(dict(payload), sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(raw.encode()).hexdigest()


class PersistentWorkerRuntimeService:
    VERSION = "v3.14"
    TABLE = "agent_worker_runtime"

    def __init__(self, db: Any):
        if db is None or not callable(getattr(db, "table", None)):
            raise RuntimeError("durable_worker_runtime_store_required")
        self.db = db

    def _agent(self, workspace_id: str, agent_id: str) -> Mapping[str, Any]:
        result = self.db.table("agent_identities").select("*").eq("workspace_id", workspace_id).eq("agent_id", agent_id).limit(1).execute()
        rows = getattr(result, "data", None) or []
        if not rows:
            raise WorkerRuntimeBlock("worker_not_found")
        return rows[0]

    def _runtime_row(self, workspace_id: str, agent_id: str) -> Optional[Mapping[str, Any]]:
        result = self.db.table(self.TABLE).select("*").eq("workspace_id", workspace_id).eq("agent_id", agent_id).limit(1).execute()
        rows = getattr(result, "data", None) or []
        return rows[0] if rows else None

    def _active_runs(self, workspace_id: str, agent_id: str) -> list[Mapping[str, Any]]:
        result = self.db.table("agent_autonomous_runs").select("run_id,status,objective,updated_at,lease_until,last_heartbeat_at").eq("workspace_id", workspace_id).eq("agent_id", agent_id).limit(200).execute()
        return list(getattr(result, "data", None) or [])

    def snapshot(self, workspace_id: str, agent_id: str) -> dict[str, Any]:
        agent = self._agent(workspace_id, agent_id)
        row = self._runtime_row(workspace_id, agent_id)
        runs = self._active_runs(workspace_id, agent_id)
        active = [r for r in runs if str(r.get("status", "")).lower() in {"running", "ready", "paused", "blocked"}]
        state = str((row or {}).get("runtime_state") or ("READY" if str(agent.get("status")) == "active" else str(agent.get("status") or "UNKNOWN").upper()))
        last = (row or {}).get("last_heartbeat_at")
        snap = WorkerRuntimeSnapshot(
            workspace_id=workspace_id,
            agent_id=agent_id,
            runtime_state=state,
            health=_health(last, state.lower()),
            last_heartbeat_at=str(last) if last else None,
            current_run_id=(row or {}).get("current_run_id") or (active[0].get("run_id") if active else None),
            current_objective=(row or {}).get("current_objective") or (active[0].get("objective") if active else None),
            checkpoint=(row or {}).get("checkpoint_json") or {},
            active_runs=len(active),
        )
        return {**snap.__dict__, "version": self.VERSION, "identity": agent,
                "authority": {"granted": False, "execution_requested": False,
                               "execution_plane": "existing Action Kernel only"}}

    def list(self, workspace_id: str, limit: int = 100) -> dict[str, Any]:
        limit = max(1, min(int(limit), 200))
        result = self.db.table("agent_identities").select("*").eq("workspace_id", workspace_id).order("updated_at", desc=True).limit(limit).execute()
        workers = []
        for agent in getattr(result, "data", None) or []:
            aid = str(agent["agent_id"])
            try:
                workers.append(self.snapshot(workspace_id, aid))
            except WorkerRuntimeBlock:
                continue
        return {"version": self.VERSION, "workspace_id": workspace_id, "authoritative": True,
                "workers": workers, "count": len(workers),
                "authority": {"granted": False, "execution_requested": False}}

    def heartbeat(self, workspace_id: str, agent_id: str, *, runtime_state: str = "READY",
                  current_run_id: Optional[str] = None, current_objective: Optional[str] = None,
                  checkpoint: Optional[Mapping[str, Any]] = None) -> dict[str, Any]:
        agent = self._agent(workspace_id, agent_id)
        if str(agent.get("status")) != "active":
            raise WorkerRuntimeBlock("worker_not_active")
        state = str(runtime_state or "READY").strip().upper()
        allowed = {"READY", "WORKING", "WAITING", "BLOCKED", "RECOVERING", "SUSPENDED"}
        if state not in allowed:
            raise WorkerRuntimeBlock("invalid_runtime_state")
        checkpoint_value = dict(checkpoint or {})
        # Checkpoint data is operational evidence, never an authority grant.
        if len(json.dumps(checkpoint_value, default=str)) > 20000:
            raise WorkerRuntimeBlock("checkpoint_too_large")
        now = _now().isoformat()
        payload = {
            "workspace_id": workspace_id,
            "agent_id": agent_id,
            "runtime_state": state,
            "current_run_id": current_run_id,
            "current_objective": current_objective,
            "checkpoint_json": checkpoint_value,
            "last_heartbeat_at": now,
        }
        payload["runtime_fingerprint"] = _fingerprint(payload)
        existing = self._runtime_row(workspace_id, agent_id)
        if existing:
            self.db.table(self.TABLE).update(payload).eq("workspace_id", workspace_id).eq("agent_id", agent_id).execute()
        else:
            self.db.table(self.TABLE).insert(payload).execute()
        return self.snapshot(workspace_id, agent_id)


__all__ = ["PersistentWorkerRuntimeService", "WorkerRuntimeSnapshot", "WorkerRuntimeBlock"]
