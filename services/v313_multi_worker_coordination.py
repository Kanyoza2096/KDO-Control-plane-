"""V3.13 — durable multi-worker coordination surface.

Coordination is a governed delegation record, not an execution plane. The
receiving worker must independently pass the existing workforce governance and
Action Kernel admission path before consequential work can occur.
"""
from __future__ import annotations
from typing import Any, Mapping
import json

from services.v71_8_multi_agent_coordination import (
    CoordinationTask,
    CoordinationStatus,
    MultiAgentCoordinationRegistry,
)


class MultiWorkerCoordinationService:
    VERSION = "v3.13"

    def __init__(self, db: Any, runtime: Any):
        if db is None or not callable(getattr(db, "table", None)):
            raise RuntimeError("durable workforce coordination store required")
        if runtime is None:
            raise RuntimeError("production workforce runtime required")
        self.db = db
        self.runtime = runtime

    def _registry(self, workspace_id: str) -> MultiAgentCoordinationRegistry:
        runtime = self.runtime.workspace_runtime(workspace_id)
        registry = runtime.get("multi_agent_coordination")
        if registry is None:
            raise RuntimeError("multi-agent coordination registry unavailable")
        if str(getattr(registry, "workspace_id", "")) != str(workspace_id):
            raise ValueError("tenant_mismatch")
        return registry

    @staticmethod
    def _task_payload(task: CoordinationTask) -> dict[str, Any]:
        return task.canonical_payload()

    @staticmethod
    def _serialize(request: Any) -> dict[str, Any]:
        return {
            "coordination_id": request.coordination_id,
            "workspace_id": request.workspace_id,
            "coordinator_agent_id": request.coordinator_agent_id,
            "target_agent_id": request.target_agent_id,
            "objective": request.objective,
            "tasks": [MultiWorkerCoordinationService._task_payload(t) for t in request.tasks],
            "status": request.status.value,
            "version": request.version,
            "coordination_fingerprint": request.coordination_fingerprint,
            "authority_granted": False,
            "execution_requested": False,
        }

    def list(self, workspace_id: str, limit: int = 100) -> dict[str, Any]:
        limit = max(1, min(int(limit), 200))
        result = self.db.table("agent_coordination_requests").select("*").eq("workspace_id", workspace_id).order("updated_at", desc=True).limit(limit).execute()
        records = []
        for row in getattr(result, "data", None) or []:
            try:
                tasks = json.loads(row.get("tasks_json") or "[]") if isinstance(row.get("tasks_json"), str) else (row.get("tasks_json") or [])
            except (TypeError, json.JSONDecodeError):
                tasks = []
            records.append({
                "coordination_id": row.get("coordination_id"),
                "workspace_id": row.get("workspace_id"),
                "coordinator_agent_id": row.get("coordinator_agent_id"),
                "target_agent_id": row.get("target_agent_id"),
                "objective": row.get("objective"),
                "tasks": tasks,
                "status": row.get("status"),
                "version": row.get("version"),
                "coordination_fingerprint": row.get("coordination_fingerprint"),
                "created_at": row.get("created_at"),
                "updated_at": row.get("updated_at"),
                "authority_granted": False,
                "execution_requested": False,
            })
        return {
            "version": self.VERSION,
            "workspace_id": workspace_id,
            "read_only": True,
            "records": records,
            "authority": {
                "coordination_is_delegation_only": True,
                "execution_requested": False,
                "consequential_execution": "existing Action Kernel only",
            },
        }

    def create(self, *, workspace_id: str, coordination_id: str, coordinator_agent_id: str,
               target_agent_id: str, objective: str, tasks: list[Mapping[str, Any]], version: str = "1") -> dict[str, Any]:
        registry = self._registry(workspace_id)
        normalized = tuple(
            CoordinationTask(
                task_id=str(t.get("task_id") or "").strip(),
                title=str(t.get("title") or "").strip(),
                capability=str(t.get("capability") or "").strip(),
                requested_scope=t.get("requested_scope") if isinstance(t.get("requested_scope"), Mapping) else {},
                rationale=str(t.get("rationale") or "")[:2000],
                depends_on=tuple(str(x) for x in (t.get("depends_on") or [])),
                metadata=t.get("metadata") if isinstance(t.get("metadata"), Mapping) else {},
            ) for t in tasks
        )
        request = registry.create(
            coordination_id=coordination_id,
            coordinator_agent_id=coordinator_agent_id,
            target_agent_id=target_agent_id,
            objective=objective,
            tasks=normalized,
            version=version,
        )
        try:
            self.db.table("agent_coordination_requests").insert({
                "coordination_id": request.coordination_id,
                "workspace_id": request.workspace_id,
                "coordinator_agent_id": request.coordinator_agent_id,
                "target_agent_id": request.target_agent_id,
                "objective": request.objective,
                "tasks_json": [self._task_payload(t) for t in request.tasks],
                "status": request.status.value,
                "version": request.version,
                "coordination_fingerprint": request.coordination_fingerprint,
            }).execute()
        except Exception:
            registry._requests.pop(request.coordination_id, None)
            raise
        return self._serialize(request)

    def assess(self, workspace_id: str, coordination_id: str) -> dict[str, Any]:
        registry = self._registry(workspace_id)
        result = registry.assess(coordination_id)
        request = registry.get(coordination_id)
        if request is None:
            raise KeyError("coordination_not_found")
        self.db.table("agent_coordination_requests").update({
            "tasks_json": [self._task_payload(t) for t in request.tasks],
            "status": request.status.value,
            "coordination_fingerprint": request.coordination_fingerprint,
        }).eq("workspace_id", workspace_id).eq("coordination_id", coordination_id).execute()
        return {
            **self._serialize(request),
            "dispositions": {k: v.value for k, v in result.dispositions.items()},
            "reasons": {k: list(v) for k, v in result.reasons.items()},
        }

    def cancel(self, workspace_id: str, coordination_id: str) -> dict[str, Any]:
        registry = self._registry(workspace_id)
        request = registry.cancel(coordination_id)
        self.db.table("agent_coordination_requests").update({
            "status": request.status.value,
            "coordination_fingerprint": request.coordination_fingerprint,
        }).eq("workspace_id", workspace_id).eq("coordination_id", coordination_id).execute()
        return self._serialize(request)
