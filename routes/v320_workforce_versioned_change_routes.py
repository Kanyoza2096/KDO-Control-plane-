"""V3.20 — governed worker configuration version routes."""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request

router = APIRouter(prefix="/api/v1/workforce", tags=["workforce-versioned-change"])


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
        raise HTTPException(503, detail="durable_workforce_versioned_change_store_unavailable")
    return db


@router.get("/optimization/versioned-changes", dependencies=[Depends(_auth_dep())])
async def list_versioned_changes(request: Request, agent_id: str | None = None, limit: int = 100):
    from services.v320_workforce_versioned_change import WorkforceVersionedChangeService
    try:
        return WorkforceVersionedChangeService(_db(request)).versions(_ctx().workspace_id, agent_id, limit)
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_versioned_change_unavailable:{str(exc)[:180]}") from exc


@router.post("/optimization/proposals/{proposal_id}/versioned-change/stage", dependencies=[Depends(_auth_dep())])
async def stage_versioned_change(request: Request, proposal_id: str):
    from services.v320_workforce_versioned_change import WorkforceVersionedChangeService
    try:
        return WorkforceVersionedChangeService(_db(request)).stage(_ctx().workspace_id, proposal_id)
    except LookupError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(409, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_versioned_change_unavailable:{str(exc)[:180]}") from exc


@router.post("/optimization/versioned-changes/{version_id}/activate", dependencies=[Depends(_auth_dep())])
async def activate_versioned_change(request: Request, version_id: str):
    from services.v320_workforce_versioned_change import WorkforceVersionedChangeService
    try:
        return WorkforceVersionedChangeService(_db(request)).activate(_ctx().workspace_id, version_id)
    except LookupError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(409, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_versioned_change_unavailable:{str(exc)[:180]}") from exc


@router.get("/optimization/versioned-changes/{version_id}/certification", dependencies=[Depends(_auth_dep())])
async def certify_versioned_change(request: Request, version_id: str):
    from services.v320_workforce_versioned_change import WorkforceVersionedChangeService
    try:
        return WorkforceVersionedChangeService(_db(request)).certify(_ctx().workspace_id, version_id)
    except LookupError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_versioned_change_unavailable:{str(exc)[:180]}") from exc


@router.get("/optimization/workers/{agent_id}/reconciliation", dependencies=[Depends(_auth_dep())])
async def reconcile_worker_version(request: Request, agent_id: str):
    from services.v320_workforce_versioned_change import WorkforceVersionedChangeService
    try:
        return WorkforceVersionedChangeService(_db(request)).reconcile(_ctx().workspace_id, agent_id)
    except LookupError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_versioned_change_unavailable:{str(exc)[:180]}") from exc


@router.post("/optimization/versioned-changes/{version_id}/rollback", dependencies=[Depends(_auth_dep())])
async def stage_governed_rollback(request: Request, version_id: str):
    from services.v320_workforce_versioned_change import WorkforceVersionedChangeService
    try:
        body: dict[str, Any] = await request.json()
    except Exception:
        body = {}
    try:
        return WorkforceVersionedChangeService(_db(request)).rollback(
            _ctx().workspace_id,
            version_id,
            body.get("approval_evidence") if isinstance(body.get("approval_evidence"), dict) else {},
        )
    except LookupError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(409, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_versioned_change_unavailable:{str(exc)[:180]}") from exc
