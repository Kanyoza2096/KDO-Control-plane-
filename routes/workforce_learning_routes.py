"""V3.12 — governed learning-by-demonstration control surface."""
from __future__ import annotations
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/v1/workforce", tags=["workforce-learning"])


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
        raise HTTPException(503, detail="durable_workforce_learning_store_unavailable")
    return db


def _write_allowed(ctx) -> bool:
    return bool(ctx.species_privileges or ctx.role in {"operator", "admin", "owner"} or ctx.has_permission("write"))


class DemonstrationBody(BaseModel):
    title: str = Field(min_length=1, max_length=240)
    description: str = Field(default="", max_length=4000)
    source_type: str = Field(default="human", pattern=r"^(human|worker)$")
    action_sequence: list[dict[str, Any]] = Field(min_length=1, max_length=100)
    evidence_refs: list[dict[str, Any]] = Field(default_factory=list, max_length=100)


@router.get("/skills-and-demonstrations", dependencies=[Depends(_auth_dep())])
async def skills_and_demonstrations(request: Request, limit: int = 100):
    ctx = _ctx()
    from services.v312_learning_by_demonstration import LearningByDemonstrationService
    try:
        return LearningByDemonstrationService(_db(request)).list(ctx.workspace_id, limit)
    except Exception as exc:
        raise HTTPException(503, detail=f"workforce_learning_unavailable:{str(exc)[:180]}") from exc


@router.post("/demonstrations", status_code=201, dependencies=[Depends(_auth_dep())])
async def capture_demonstration(body: DemonstrationBody, request: Request):
    ctx = _ctx()
    if not _write_allowed(ctx):
        raise HTTPException(403, detail="operator_or_write_authority_required")
    from services.v312_learning_by_demonstration import LearningByDemonstrationService
    try:
        return LearningByDemonstrationService(_db(request)).capture(
            workspace_id=ctx.workspace_id, title=body.title, description=body.description,
            source_type=body.source_type, source_actor_id=ctx.principal_id,
            action_sequence=body.action_sequence, evidence_refs=body.evidence_refs,
        )
    except ValueError as exc:
        raise HTTPException(422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"demonstration_capture_failed:{str(exc)[:180]}") from exc


@router.post("/skills/{skill_candidate_id}/validate", dependencies=[Depends(_auth_dep())])
async def validate_skill(skill_candidate_id: str, request: Request):
    ctx = _ctx()
    if not _write_allowed(ctx):
        raise HTTPException(403, detail="operator_or_write_authority_required")
    from services.v312_learning_by_demonstration import LearningByDemonstrationService
    try:
        return LearningByDemonstrationService(_db(request)).validate_skill(ctx.workspace_id, skill_candidate_id)
    except KeyError as exc:
        raise HTTPException(404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, detail=f"skill_validation_failed:{str(exc)[:180]}") from exc
