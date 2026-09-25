"""V3.13 — governed multi-worker coordination API."""
from __future__ import annotations
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/v1/workforce", tags=["workforce-coordination"])


def _auth_dep():
    from api.v1 import require_auth
    return require_auth


def _ctx():
    from core.request_context import require_request_context
    return require_request_context()


def _db(request: Request):
    container = getattr(request.app.state, "container", None)
    db = getattr(getattr(container, "supabase_service", None), "client", None) if container else None
    if db is None:
        raise HTTPException(503, detail="durable_workforce_coordination_store_unavailable")
    return db


def _runtime(request: Request):
    runtime = getattr(request.app.state, "production_runtime", None)
    if runtime is None:
        raise HTTPException(503, detail="production_workforce_runtime_unavailable")
    return runtime


def _write_allowed(ctx) -> bool:
    return bool(ctx.species_privileges or ctx.role in {"operator", "admin", "owner"} or ctx.has_permission("write"))


class CoordinationTaskBody(BaseModel):
    task_id: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=240)
    capability: str = Field(min_length=1, max_length=160)
    requested_scope: dict[str, Any] = Field(default_factory=dict)
    rationale: str = Field(default="", max_length=2000)
    depends_on: list[str] = Field(default_factory=list, max_length=50)
    metadata: dict[str, Any] = Field(default_factory=dict)


class CoordinationBody(BaseModel):
    coordination_id: str = Field(min_length=1, max_length=160)
    coordinator_agent_id: str = Field(min_length=1, max_length=160)
    target_agent_id: str = Field(min_length=1, max_length=160)
    objective: str = Field(min_length=1, max_length=2000)
    tasks: list[CoordinationTaskBody] = Field(min_length=1, max_length=100)
    version: str = Field(default="1", min_length=1, max_length=40)


@router.get("/coordination", dependencies=[Depends(_auth_dep())])
async def list_coordination(request: Request, limit: int = 100):
    ctx = _ctx()
    from services.v313_multi_worker_coordination import MultiWorkerCoordinationService
    try:
        return MultiWorkerCoordinationService(_db(request), _runtime(request)).list(ctx.workspace_id, limit)
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_coordination_unavailable:{str(exc)[:180]}") from exc


@router.post("/coordination", status_code=201, dependencies=[Depends(_auth_dep())])
async def create_coordination(body: CoordinationBody, request: Request):
    ctx = _ctx()
    if not _write_allowed(ctx):
        raise HTTPException(403, detail="operator_or_write_authority_required")
    from services.v313_multi_worker_coordination import MultiWorkerCoordinationService
    try:
        return MultiWorkerCoordinationService(_db(request), _runtime(request)).create(
            workspace_id=ctx.workspace_id,
            coordination_id=body.coordination_id,
            coordinator_agent_id=body.coordinator_agent_id,
            target_agent_id=body.target_agent_id,
            objective=body.objective,
            tasks=[t.model_dump() for t in body.tasks],
            version=body.version,
        )
    except ValueError as exc:
        raise HTTPException(422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"coordination_create_failed:{str(exc)[:180]}") from exc


@router.post("/coordination/{coordination_id}/assess", dependencies=[Depends(_auth_dep())])
async def assess_coordination(coordination_id: str, request: Request):
    ctx = _ctx()
    if not _write_allowed(ctx):
        raise HTTPException(403, detail="operator_or_write_authority_required")
    from services.v313_multi_worker_coordination import MultiWorkerCoordinationService
    try:
        return MultiWorkerCoordinationService(_db(request), _runtime(request)).assess(ctx.workspace_id, coordination_id)
    except KeyError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"coordination_assessment_failed:{str(exc)[:180]}") from exc


@router.post("/coordination/{coordination_id}/cancel", dependencies=[Depends(_auth_dep())])
async def cancel_coordination(coordination_id: str, request: Request):
    ctx = _ctx()
    if not _write_allowed(ctx):
        raise HTTPException(403, detail="operator_or_write_authority_required")
    from services.v313_multi_worker_coordination import MultiWorkerCoordinationService
    try:
        return MultiWorkerCoordinationService(_db(request), _runtime(request)).cancel(ctx.workspace_id, coordination_id)
    except ValueError as exc:
        raise HTTPException(422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"coordination_cancel_failed:{str(exc)[:180]}") from exc

@router.get("/control-plane", dependencies=[Depends(_auth_dep())])
async def workforce_control_plane(request: Request):
    """Workspace-scoped read model for the existing workforce control plane."""
    ctx = _ctx()
    from services.v313_multi_worker_coordination import MultiWorkerCoordinationService
    db = _db(request)
    runtime = _runtime(request)
    try:
        def rows(table: str, limit: int = 200):
            result = db.table(table).select("*").eq("workspace_id", ctx.workspace_id).limit(limit).execute()
            return getattr(result, "data", None) or []
        coordination = MultiWorkerCoordinationService(db, runtime).list(ctx.workspace_id, 200)
        agents = rows("agent_identities")
        plans = rows("agent_plans")
        runs = rows("agent_autonomous_runs")
        budgets = rows("agent_budgets")
        return {
            "version": "v3.13",
            "workspace_id": ctx.workspace_id,
            "authoritative": True,
            "agents": agents,
            "plans": plans,
            "runs": runs,
            "budgets": budgets,
            "coordination": coordination["records"],
            "runtime": {
                "production_runtime": True,
                "restart_safe_control_plane": True,
                "execution_plane": "existing Action Kernel only",
            },
            "authority": {
                "coordination_is_delegation_only": True,
                "execution_requested": False,
                "authority_granted": False,
            },
        }
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_control_plane_unavailable:{str(exc)[:180]}") from exc
