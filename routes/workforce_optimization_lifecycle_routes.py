"""V3.18 — governed workforce optimization lifecycle routes."""
from fastapi import APIRouter, Depends, HTTPException, Request
router = APIRouter(prefix="/api/v1/workforce", tags=["workforce-optimization-lifecycle"])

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
        raise HTTPException(503, detail="durable_workforce_optimization_lifecycle_store_unavailable")
    return db

@router.get("/optimization/lifecycle", dependencies=[Depends(_auth_dep())])
async def optimization_lifecycle(request: Request, limit: int = 100):
    from services.v318_workforce_optimization_lifecycle import WorkforceOptimizationLifecycleService
    try:
        return WorkforceOptimizationLifecycleService(_db(request)).lifecycle(_ctx().workspace_id, limit)
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_optimization_lifecycle_unavailable:{str(exc)[:180]}") from exc

@router.post("/optimization/candidates/{candidate_id}/prepare", dependencies=[Depends(_auth_dep())])
async def prepare_optimization_candidate(request: Request, candidate_id: str):
    from services.v318_workforce_optimization_lifecycle import WorkforceOptimizationLifecycleService
    try:
        return WorkforceOptimizationLifecycleService(_db(request)).prepare(_ctx().workspace_id, candidate_id)
    except LookupError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(409, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_optimization_lifecycle_unavailable:{str(exc)[:180]}") from exc
