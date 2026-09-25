"""V3.16 — workforce economics/resource admission evidence."""
from fastapi import APIRouter, Depends, HTTPException, Request
router=APIRouter(prefix="/api/v1/workforce", tags=["workforce-economics"])
def _auth_dep():
    from api.v1 import require_auth
    return require_auth
def _ctx():
    from core.request_context import require_request_context
    return require_request_context()
def _db(request: Request):
    c=getattr(request.app.state,"container",None); db=getattr(getattr(c,"supabase_service",None),"client",None) if c else None
    if db is None: raise HTTPException(503, detail="durable_workforce_economics_store_unavailable")
    return db
@router.get("/economics", dependencies=[Depends(_auth_dep())])
async def workforce_economics(request: Request):
    from services.v316_workforce_economics import WorkforceEconomicsService
    try: return WorkforceEconomicsService(_db(request)).overview(_ctx().workspace_id)
    except Exception as exc: raise HTTPException(503,detail=f"workforce_economics_unavailable:{str(exc)[:180]}") from exc
@router.get("/economics/admission", dependencies=[Depends(_auth_dep())])
async def workforce_economics_admission(request: Request, capability: str|None=None, estimated_actions: int=1, estimated_cost: float=0.0, estimated_risk_units: float=0.0):
    from services.v316_workforce_economics import WorkforceEconomicsService
    try: return WorkforceEconomicsService(_db(request)).evaluate(_ctx().workspace_id, capability=capability, estimated_actions=estimated_actions, estimated_cost=estimated_cost, estimated_risk_units=estimated_risk_units)
    except ValueError as exc: raise HTTPException(422,detail=str(exc)) from exc
    except Exception as exc: raise HTTPException(503,detail=f"workforce_economics_unavailable:{str(exc)[:180]}") from exc
