"""V3.19 — authoritative optimization simulation routes."""
from fastapi import APIRouter, Depends, HTTPException, Request

router = APIRouter(prefix="/api/v1/workforce", tags=["workforce-optimization-simulation"])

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
        raise HTTPException(503, detail="durable_workforce_optimization_simulation_store_unavailable")
    return db

@router.post("/optimization/proposals/{proposal_id}/simulate", dependencies=[Depends(_auth_dep())])
async def simulate_optimization_proposal(request: Request, proposal_id: str):
    from services.v319_workforce_optimization_simulation import WorkforceOptimizationSimulationService
    try:
        return WorkforceOptimizationSimulationService(_db(request)).simulate(_ctx().workspace_id, proposal_id)
    except LookupError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(409, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_optimization_simulation_unavailable:{str(exc)[:180]}") from exc

@router.get("/optimization/proposals/{proposal_id}/simulation", dependencies=[Depends(_auth_dep())])
async def get_optimization_simulation(request: Request, proposal_id: str):
    db = _db(request)
    result = db.table("workforce_optimization_simulations").select("*").eq("workspace_id", _ctx().workspace_id).eq("proposal_id", proposal_id).order("created_at", desc=True).limit(1).execute()
    rows = list(getattr(result, "data", None) or [])
    if not rows:
        raise HTTPException(404, detail="optimization_simulation_not_found")
    return {"version": "v3.19", "workspace_id": _ctx().workspace_id, "simulation": rows[0], "authority": {"approval_granted": False, "configuration_mutation_allowed": False, "policy_mutation_allowed": False, "execution_requested": False, "budget_reserved": False}}
