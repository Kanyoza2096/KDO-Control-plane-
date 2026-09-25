"""V3.12 — structured learning by demonstration, without authority leakage."""
from __future__ import annotations

import hashlib
import json
import re
from dataclasses import dataclass
from typing import Any, Mapping

SENSITIVE_KEYS = re.compile(r"(?:token|secret|password|api[_-]?key|access[_-]?key|refresh[_-]?token|authorization|cookie|credential)", re.I)
ALLOWED_SOURCE_TYPES = {"human", "worker"}
RISK_ORDER = {"low": 1, "medium": 2, "high": 3, "critical": 4, "unknown": 0}


def _fingerprint(value: Any) -> str:
    raw = json.dumps(value, sort_keys=True, separators=(",", ":"), default=str).encode()
    return hashlib.sha256(raw).hexdigest()


def redact_sensitive(value: Any) -> Any:
    """Remove credential-bearing fields before durable evidence is persisted."""
    if isinstance(value, Mapping):
        out = {}
        for key, item in value.items():
            if SENSITIVE_KEYS.search(str(key)):
                out[str(key)] = "[REDACTED]"
            else:
                out[str(key)] = redact_sensitive(item)
        return out
    if isinstance(value, list):
        return [redact_sensitive(item) for item in value]
    return value


def _validate_sequence(sequence: Any) -> list[dict[str, Any]]:
    if not isinstance(sequence, list) or not sequence:
        raise ValueError("action_sequence must contain at least one structured step")
    normalized: list[dict[str, Any]] = []
    for index, step in enumerate(sequence):
        if not isinstance(step, Mapping):
            raise ValueError(f"action_sequence[{index}] must be an object")
        action_type = str(step.get("action_type") or "").strip()
        if not action_type or len(action_type) > 160:
            raise ValueError(f"action_sequence[{index}].action_type is required")
        params = step.get("parameters") or {}
        if not isinstance(params, Mapping):
            raise ValueError(f"action_sequence[{index}].parameters must be an object")
        normalized.append({
            "step": index + 1,
            "action_type": action_type,
            "parameters": redact_sensitive(dict(params)),
            "expected_output": redact_sensitive(step.get("expected_output")) if step.get("expected_output") is not None else None,
            "notes": str(step.get("notes") or "")[:2000],
        })
    return normalized


@dataclass(frozen=True)
class DemonstrationRecord:
    demonstration_id: str
    workspace_id: str
    title: str
    status: str
    skill_candidate_id: str


class LearningByDemonstrationService:
    VERSION = "v3.12"

    def __init__(self, db: Any):
        if db is None:
            raise RuntimeError("durable workforce learning store required")
        self.db = db

    @staticmethod
    def _kernel_contracts(db: Any) -> dict[str, Any]:
        from services.action_kernel import build_default_action_kernel
        kernel = build_default_action_kernel(db=db, allow_in_memory=False)
        return dict(getattr(kernel, "_contracts", {}))

    @staticmethod
    def _contract_fingerprint(contract: Any) -> str:
        payload = {
            "action_type": contract.action_type,
            "risk_level": contract.risk_level,
            "required_parameters": list(contract.required_parameters),
            "irreversible": bool(contract.irreversible),
            "requires_approval": bool(contract.requires_approval),
            "autonomous_retryable": bool(contract.autonomous_retryable),
        }
        return _fingerprint(payload)

    def capture(self, *, workspace_id: str, title: str, description: str, source_type: str,
                source_actor_id: str, action_sequence: Any, evidence_refs: Any = None) -> dict[str, Any]:
        workspace_id = str(workspace_id or "").strip()
        if not workspace_id:
            raise ValueError("workspace_id is required")
        title = str(title or "").strip()
        if not title:
            raise ValueError("title is required")
        source_type = str(source_type or "").strip().lower()
        if source_type not in ALLOWED_SOURCE_TYPES:
            raise ValueError("source_type must be human or worker")
        actor = str(source_actor_id or "").strip()
        if not actor:
            raise ValueError("source_actor_id is required")
        sequence = _validate_sequence(action_sequence)
        refs = evidence_refs if isinstance(evidence_refs, list) else []
        refs = redact_sensitive(refs)[:100]
        payload = {"workspace_id": workspace_id, "title": title, "description": str(description or "")[:4000],
                   "source_type": source_type, "source_actor_id": actor, "action_sequence": sequence,
                   "evidence_refs": refs, "version": "1"}
        demo_fp = _fingerprint(payload)
        demonstration_id = "demo_" + demo_fp[:32]
        contracts = self._kernel_contracts(self.db)
        contract_fingerprints = {}
        risks = []
        capabilities = []
        for step in sequence:
            action_type = step["action_type"]
            contract = contracts.get(action_type)
            if contract is not None:
                contract_fingerprints[action_type] = self._contract_fingerprint(contract)
                risks.append(contract.risk_level)
                capabilities.append(action_type)
        risk = max(risks, key=lambda r: RISK_ORDER[r]) if risks else "unknown"
        skill_id = "skill_" + _fingerprint({"workspace_id": workspace_id, "demonstration_id": demonstration_id})[:32]
        normalized = {"trigger": "demonstrated_procedure", "steps": sequence}
        skill_fp = _fingerprint({"workspace_id": workspace_id, "demonstration_id": demonstration_id,
                                 "normalized_procedure": normalized, "contracts": contract_fingerprints, "version": "1"})
        self.db.table("workforce_demonstrations").insert({
            "demonstration_id": demonstration_id, "workspace_id": workspace_id, "title": title,
            "description": payload["description"], "source_type": source_type, "source_actor_id": actor,
            "action_sequence": sequence, "evidence_refs": refs, "status": "CAPTURED", "version": "1",
            "fingerprint": demo_fp,
        }).execute()
        self.db.table("workforce_skill_candidates").insert({
            "skill_candidate_id": skill_id, "workspace_id": workspace_id, "demonstration_id": demonstration_id,
            "name": title, "normalized_procedure": normalized, "required_capabilities": sorted(set(capabilities)),
            "action_contract_fingerprints": contract_fingerprints, "risk_level": risk,
            "validation_state": "PENDING", "governance_state": "NOT_REQUESTED",
            "certification_state": "NOT_PROVEN", "authority_granted": False, "version": "1",
            "fingerprint": skill_fp,
        }).execute()
        return {"demonstration_id": demonstration_id, "skill_candidate_id": skill_id, "status": "CAPTURED",
                "validation_state": "PENDING", "authority_granted": False, "risk_level": risk,
                "redaction_applied": True}

    def list(self, workspace_id: str, limit: int = 100) -> dict[str, Any]:
        limit = max(1, min(int(limit), 200))
        demos = self.db.table("workforce_demonstrations").select("*").eq("workspace_id", workspace_id).order("captured_at", desc=True).limit(limit).execute()
        skills = self.db.table("workforce_skill_candidates").select("*").eq("workspace_id", workspace_id).order("updated_at", desc=True).limit(limit).execute()
        return {"version": self.VERSION, "workspace_id": workspace_id, "read_only": True,
                "demonstrations": getattr(demos, "data", None) or [], "skill_candidates": getattr(skills, "data", None) or [],
                "authority": {"capture_is_learning_only": True, "execution_authority_granted": False,
                              "consequential_execution": "existing Action Kernel only"}}

    def validate_skill(self, workspace_id: str, skill_candidate_id: str) -> dict[str, Any]:
        result = self.db.table("workforce_skill_candidates").select("*").eq("workspace_id", workspace_id).eq("skill_candidate_id", skill_candidate_id).limit(1).execute()
        rows = getattr(result, "data", None) or []
        if not rows:
            raise KeyError("skill_candidate_not_found")
        skill = rows[0]
        contracts = self._kernel_contracts(self.db)
        findings = []
        observed_risks = []
        for step in (skill.get("normalized_procedure") or {}).get("steps", []):
            action_type = str(step.get("action_type") or "")
            contract = contracts.get(action_type)
            if contract is None:
                findings.append({"state": "UNKNOWN", "action_type": action_type, "reason": "action_contract_not_exposed"})
                continue
            observed_risks.append(contract.risk_level)
            expected = (skill.get("action_contract_fingerprints") or {}).get(action_type)
            current = self._contract_fingerprint(contract)
            if expected != current:
                findings.append({"state": "BLOCKED", "action_type": action_type, "reason": "action_contract_fingerprint_changed"})
            missing = [k for k in contract.required_parameters if (step.get("parameters") or {}).get(k) in (None, "", "[REDACTED]")]
            if missing:
                findings.append({"state": "BLOCKED", "action_type": action_type, "reason": "required_parameter_missing", "parameters": missing})
        state = "BLOCKED" if any(f["state"] == "BLOCKED" for f in findings) else ("UNKNOWN" if findings else "PASS")
        self.db.table("workforce_skill_candidates").update({"validation_state": state}).eq("workspace_id", workspace_id).eq("skill_candidate_id", skill_candidate_id).execute()
        return {"skill_candidate_id": skill_candidate_id, "validation_state": state, "findings": findings,
                "risk_level": max(observed_risks, key=lambda r: RISK_ORDER[r]) if observed_risks else "unknown",
                "authority_granted": False, "execution_invoked": False}
