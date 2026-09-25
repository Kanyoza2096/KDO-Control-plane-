"""V3.14 — persistent worker runtime observation and heartbeat routes."""
from __future__ import annotations
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/v1/workforce", tags=["workforce-runtime"])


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
        raise HTTPException(503, detail="durable_worker_runtime_store_unavailable")
    return db


class HeartbeatBody(BaseModel):
    runtime_state: str = Field(default="READY", min_length=1, max_length=40)
    current_run_id: Optional[str] = Field(default=None, max_length=160)
    current_objective: Optional[str] = Field(default=None, max_length=2000)
    checkpoint: dict[str, Any] = Field(default_factory=dict)


@router.get("/runtime", dependencies=[Depends(_auth_dep())])
async def list_worker_runtime(request: Request, limit: int = 100):
    ctx = _ctx()
    from services.v314_persistent_worker_runtime import PersistentWorkerRuntimeService
    try:
        return PersistentWorkerRuntimeService(_db(request)).list(ctx.workspace_id, limit)
    except Exception as exc:
        raise HTTPException(503, detail=f"worker_runtime_unavailable:{str(exc)[:180]}") from exc


@router.get("/runtime/{agent_id}", dependencies=[Depends(_auth_dep())])
async def get_worker_runtime(agent_id: str, request: Request):
    ctx = _ctx()
    from services.v314_persistent_worker_runtime import PersistentWorkerRuntimeService
    try:
        return PersistentWorkerRuntimeService(_db(request)).snapshot(ctx.workspace_id, agent_id)
    except ValueError as exc:
        if str(exc) == "worker_not_found":
            raise HTTPException(404, detail=str(exc)) from exc
        raise HTTPException(422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"worker_runtime_unavailable:{str(exc)[:180]}") from exc


@router.post("/runtime/{agent_id}/heartbeat", dependencies=[Depends(_auth_dep())])
async def worker_heartbeat(agent_id: str, body: HeartbeatBody, request: Request):
    ctx = _ctx()
    # Heartbeat updates operational state only. It cannot execute work, alter
    # permissions, change policy, or grant worker authority.
    try:
        from services.v314_persistent_worker_runtime import PersistentWorkerRuntimeService
        return PersistentWorkerRuntimeService(_db(request)).heartbeat(
            ctx.workspace_id, agent_id,
            runtime_state=body.runtime_state,
            current_run_id=body.current_run_id,
            current_objective=body.current_objective,
            checkpoint=body.checkpoint,
        )
    except ValueError as exc:
        code = str(exc)
        raise HTTPException(422, detail=code) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"worker_heartbeat_failed:{str(exc)[:180]}") from exc
