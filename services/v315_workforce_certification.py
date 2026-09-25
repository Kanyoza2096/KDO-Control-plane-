"""V3.15 — backend-authoritative workforce certification dossier.

Certification is evidence aggregation only. It never grants worker authority,
changes policy, promotes a worker, or executes an action. A worker cannot be
reported CERTIFIED unless every required certification gate is proven by an
authoritative source; offline structural evidence alone remains NOT_PROVEN.
"""
from __future__ import annotations
from typing import Any
import hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

from services.v71_12_workforce_certification import run_offline_certification


def _fp(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, default=str, separators=(",", ":")).encode()).hexdigest()

class WorkforceCertificationService:
    VERSION = "v3.15"

    def __init__(self, db: Any):
        if db is None or not callable(getattr(db, "table", None)):
            raise RuntimeError("durable workforce certification store required")
        self.db = db

    def _rows(self, table: str, workspace_id: str, limit: int = 200):
        q = self.db.table(table).select("*").eq("workspace_id", workspace_id).limit(limit)
        return list(getattr(q.execute(), "data", None) or [])

    def _worker(self, workspace_id: str, agent_id: str):
        rows = self._rows("agent_identities", workspace_id, 200)
        for row in rows:
            if str(row.get("agent_id")) == str(agent_id):
                return row
        return None

    def dossier(self, workspace_id: str, agent_id: str) -> dict[str, Any]:
        worker = self._worker(workspace_id, agent_id)
        if worker is None:
            raise KeyError("worker_not_found")
        runtime = [r for r in self._rows("agent_worker_runtime", workspace_id, 200) if str(r.get("agent_id")) == str(agent_id)]
        runs = [r for r in self._rows("agent_autonomous_runs", workspace_id, 200) if str(r.get("agent_id")) == str(agent_id)]
        skills = self._rows("workforce_skill_candidates", workspace_id, 200)
        skills = [s for s in skills if str(s.get("assigned_agent_id") or "") == str(agent_id)]
        coordination = self._rows("agent_coordination_requests", workspace_id, 200)
        coordination = [c for c in coordination if str(c.get("coordinator_agent_id")) == str(agent_id) or str(c.get("target_agent_id")) == str(agent_id)]
        offline = run_offline_certification(ROOT)
        findings = [
            {"control": "worker_identity", "status": "PASS" if str(worker.get("status")) == "active" else "FAIL", "detail": "durable workspace-scoped worker identity is active" if str(worker.get("status")) == "active" else "worker identity is not active"},
            {"control": "persistent_runtime", "status": "PASS" if runtime else "NOT_PROVEN", "detail": "persistent runtime record exists" if runtime else "no persistent runtime record is exposed for this worker"},
            {"control": "skill_evidence", "status": "PASS" if any(str(s.get("certification_state")) == "CERTIFIED" for s in skills) else ("NOT_PROVEN" if not skills else "OBSERVED"), "detail": f"{len(skills)} workspace-scoped skill candidates observed"},
            {"control": "coordination_evidence", "status": "PASS" if coordination else "NOT_PROVEN", "detail": f"{len(coordination)} durable coordination records observed"},
            {"control": "live_execution", "status": "NOT_PROVEN", "detail": "live provider execution, credentials, concurrency and external side effects require independent live evidence"},
            {"control": "production_recovery", "status": "NOT_PROVEN", "detail": "production crash/restart recovery requires deployment evidence"},
        ]
        # The existing structural workforce certification is intentionally included
        # as evidence, but its NOT_PROVEN gates prevent promotion to CERTIFIED.
        findings.extend({"control": f"structural:{f.control}", "status": f.status.value, "detail": f.detail} for f in offline.findings)
        overall = "FAIL" if any(f["status"] == "FAIL" for f in findings) else ("NOT_PROVEN" if any(f["status"] == "NOT_PROVEN" for f in findings) else "CERTIFIED")
        evidence = {"worker": worker, "runtime_records": runtime, "active_runs": runs, "skills": skills, "coordination": coordination, "structural_report": {"status": offline.status.value, "findings": [f.__dict__ for f in offline.findings]}}
        return {"version": self.VERSION, "workspace_id": workspace_id, "agent_id": agent_id, "certification": overall, "findings": findings, "fingerprint": _fp(evidence), "authority": {"authority_granted": False, "execution_requested": False, "customer_exposure": False, "promotion_allowed": False}, "evidence": {"skill_count": len(skills), "coordination_count": len(coordination), "runtime_present": bool(runtime), "active_runs": len([r for r in runs if str(r.get("status", "")).lower() in {"running", "ready", "paused", "blocked"}]), "structural_certification": offline.status.value}}

    def list(self, workspace_id: str, limit: int = 100) -> dict[str, Any]:
        workers = self._rows("agent_identities", workspace_id, min(max(int(limit),1),200))
        dossiers=[]
        for w in workers:
            try: dossiers.append(self.dossier(workspace_id, str(w.get("agent_id"))))
            except KeyError: continue
        return {"version": self.VERSION, "workspace_id": workspace_id, "authoritative": True, "workers": dossiers, "count": len(dossiers), "authority": {"authority_granted": False, "promotion_allowed": False}}
