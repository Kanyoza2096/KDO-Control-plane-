"""V3.17 — workforce self-optimization evidence and candidate routes."""
from fastapi import APIRouter, Depends, HTTPException, Request
router = APIRouter(prefix="/api/v1/workforce", tags=["workforce-optimization"])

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
        raise HTTPException(503, detail="durable_workforce_optimization_store_unavailable")
    return db

@router.get("/optimization/evidence", dependencies=[Depends(_auth_dep())])
async def workforce_optimization_evidence(request: Request):
    from services.v317_workforce_self_optimization import WorkforceSelfOptimizationService
    try:
        return WorkforceSelfOptimizationService(_db(request)).evidence(_ctx().workspace_id)
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_optimization_unavailable:{str(exc)[:180]}") from exc

@router.get("/optimization/candidates", dependencies=[Depends(_auth_dep())])
async def workforce_optimization_candidates(request: Request, limit: int = 100):
    from services.v317_workforce_self_optimization import WorkforceSelfOptimizationService
    try:
        return WorkforceSelfOptimizationService(_db(request)).candidates(_ctx().workspace_id, limit)
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_optimization_unavailable:{str(exc)[:180]}") from exc

@router.post("/optimization/candidates/generate", dependencies=[Depends(_auth_dep())])
async def generate_workforce_optimization_candidates(request: Request):
    from services.v317_workforce_self_optimization import WorkforceSelfOptimizationService
    try:
        return WorkforceSelfOptimizationService(_db(request)).generate(_ctx().workspace_id)
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_optimization_unavailable:{str(exc)[:180]}") from exc
