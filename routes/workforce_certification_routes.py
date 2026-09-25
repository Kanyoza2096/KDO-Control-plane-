"""V3.15 — governed workforce certification evidence routes."""
from fastapi import APIRouter, Depends, HTTPException, Request
router=APIRouter(prefix="/api/v1/workforce", tags=["workforce-certification"])
def _auth_dep():
    from api.v1 import require_auth
    return require_auth
def _ctx():
    from core.request_context import require_request_context
    return require_request_context()
def _db(request: Request):
    c=getattr(request.app.state,"container",None); db=getattr(getattr(c,"supabase_service",None),"client",None) if c else None
    if db is None: raise HTTPException(503, detail="durable_workforce_certification_store_unavailable")
    return db
@router.get("/certification", dependencies=[Depends(_auth_dep())])
async def list_workforce_certification(request: Request, limit: int=100):
    from services.v315_workforce_certification import WorkforceCertificationService
    ctx=_ctx()
    try: return WorkforceCertificationService(_db(request)).list(ctx.workspace_id,limit)
    except Exception as exc: raise HTTPException(503,detail=f"workforce_certification_unavailable:{str(exc)[:180]}") from exc
@router.get("/certification/{agent_id}", dependencies=[Depends(_auth_dep())])
async def get_workforce_certification(agent_id: str, request: Request):
    from services.v315_workforce_certification import WorkforceCertificationService
    ctx=_ctx()
    try: return WorkforceCertificationService(_db(request)).dossier(ctx.workspace_id,agent_id)
    except KeyError as exc: raise HTTPException(404,detail=str(exc)) from exc
    except Exception as exc: raise HTTPException(503,detail=f"workforce_certification_unavailable:{str(exc)[:180]}") from exc
