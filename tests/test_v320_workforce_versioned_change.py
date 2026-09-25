from services.v320_workforce_versioned_change import WorkforceVersionedChangeService


class Result:
    def __init__(self, data):
        self.data = data


class Query:
    def __init__(self, db, table):
        self.db, self.table_name = db, table
        self.filters = []
        self.limit_n = None

    def select(self, *_):
        return self

    def eq(self, key, value):
        self.filters.append(("eq", key, value))
        return self

    def neq(self, key, value):
        self.filters.append(("neq", key, value))
        return self

    def limit(self, n):
        self.limit_n = n
        return self

    def order(self, key, desc=False):
        rows = self.db.tables.get(self.table_name, [])
        self._order = (key, desc)
        return self

    def _rows(self):
        rows = list(self.db.tables.get(self.table_name, []))
        for op, key, value in self.filters:
            if op == "eq":
                rows = [r for r in rows if str(r.get(key)) == str(value)]
            else:
                rows = [r for r in rows if str(r.get(key)) != str(value)]
        if hasattr(self, "_order"):
            key, desc = self._order
            rows.sort(key=lambda r: str(r.get(key) or ""), reverse=desc)
        return rows[:self.limit_n] if self.limit_n else rows

    def execute(self):
        return Result(getattr(self, '_saved', self._rows()))

    def update(self, values):
        for row in self._rows():
            row.update(values)
        return self

    def upsert(self, row, on_conflict=None):
        table = self.db.tables.setdefault(self.table_name, [])
        key = (row.get("workspace_id"), row.get("version_id") or row.get("proposal_id"))
        existing = next(
            (
                r for r in table
                if (r.get("workspace_id"), r.get("version_id") or r.get("proposal_id")) == key
            ),
            None,
        )
        if existing:
            existing.update(row)
            out = existing
        else:
            table.append(dict(row))
            out = row
        self._saved = [out]
        return self


class DB:
    def __init__(self, tables):
        self.tables = tables

    def table(self, name):
        return Query(self, name)


def base_db():
    proposal_fp = "proposal-fp"
    return DB({
        "workforce_optimization_change_proposals": [{
            "workspace_id": "ws1",
            "proposal_id": "p1",
            "candidate_id": "c1",
            "state": "SIMULATION_COMPLETE",
            "simulation_state": "READY_FOR_GOVERNANCE",
            "governance_state": "APPROVED",
            "approval_state": "APPROVED",
            "fingerprint": proposal_fp,
            "approval_evidence": {
                "approval_id": "approval-1",
                "actor": "operator-1",
                "decision": "APPROVED",
            },
            "change_spec": {
                "target_agent_id": "a1",
                "proposed_change": {"strategy": "bounded-v2"},
            },
        }],
        "workforce_optimization_simulations": [{
            "workspace_id": "ws1",
            "simulation_id": "sim1",
            "proposal_id": "p1",
            "state": "READY_FOR_GOVERNANCE",
            "fingerprint": "simulation-fp",
            "snapshot": {"proposal_fingerprint": proposal_fp},
        }],
        "agent_identities": [{
            "workspace_id": "ws1",
            "agent_id": "a1",
            "status": "active",
        }],
        "agent_worker_runtime": [{
            "workspace_id": "ws1",
            "agent_id": "a1",
            "runtime_state": "READY",
            "current_config_version_id": None,
            "desired_config_version_id": None,
        }],
        "workforce_worker_config_versions": [],
    })


def test_stage_requires_governance_and_creates_version():
    db = base_db()
    result = WorkforceVersionedChangeService(db).stage("ws1", "p1")
    version = result["config_version"]
    assert result["action"] == "staged"
    assert version["state"] == "STAGED"
    assert version["version_number"] == 1
    assert version["config"] == {"strategy": "bounded-v2"}
    assert version["simulation_id"] == "sim1"
    assert version["approval_id"] == "approval-1"
    assert result["authority"]["provider_called"] is False
    assert result["authority"]["action_outbox_written"] is False


def test_activation_publishes_desired_state_but_does_not_fake_runtime_current():
    db = base_db()
    staged = WorkforceVersionedChangeService(db).stage("ws1", "p1")["config_version"]
    result = WorkforceVersionedChangeService(db).activate("ws1", staged["version_id"])
    runtime = db.tables["agent_worker_runtime"][0]
    assert result["action"] == "activation_requested"
    assert runtime["desired_config_version_id"] == staged["version_id"]
    assert runtime["current_config_version_id"] is None
    assert db.tables["workforce_worker_config_versions"][0]["state"] == "ACTIVATION_REQUESTED"


def test_reconciliation_and_certification_require_runtime_evidence():
    db = base_db()
    service = WorkforceVersionedChangeService(db)
    staged = service.stage("ws1", "p1")["config_version"]
    service.activate("ws1", staged["version_id"])

    before = service.certify("ws1", staged["version_id"])
    assert before["certification"] == "NOT_PROVEN"

    db.tables["agent_worker_runtime"][0]["current_config_version_id"] = staged["version_id"]
    recon = service.reconcile("ws1", "a1")
    assert recon["reconciliation"] == "RECONCILED"
    assert db.tables["workforce_worker_config_versions"][0]["state"] == "ACTIVE"

    after = service.certify("ws1", staged["version_id"])
    assert after["certification"] == "CERTIFIED"
    assert all(x["state"] == "PASS" for x in after["checks"])


def test_rollback_is_a_new_governed_version():
    db = base_db()
    service = WorkforceVersionedChangeService(db)
    first = service.stage("ws1", "p1")["config_version"]
    service.activate("ws1", first["version_id"])

    # A second approved change is represented by another proposal/simulation.
    db.tables["workforce_optimization_change_proposals"].append({
        "workspace_id": "ws1", "proposal_id": "p2", "candidate_id": "c2",
        "state": "SIMULATION_COMPLETE", "simulation_state": "READY_FOR_GOVERNANCE",
        "governance_state": "APPROVED", "approval_state": "APPROVED",
        "fingerprint": "proposal-fp-2",
        "approval_evidence": {"approval_id": "approval-2", "actor": "operator-1", "decision": "APPROVED"},
        "change_spec": {"target_agent_id": "a1", "proposed_change": {"strategy": "bounded-v3"}},
    })
    db.tables["workforce_optimization_simulations"].append({
        "workspace_id": "ws1", "simulation_id": "sim2", "proposal_id": "p2",
        "state": "READY_FOR_GOVERNANCE", "fingerprint": "simulation-fp-2",
        "snapshot": {"proposal_fingerprint": "proposal-fp-2"},
    })
    second = service.stage("ws1", "p2")["config_version"]
    rollback = service.rollback("ws1", second["version_id"], {
        "governance_evidence": {
            "decision_id": "governance-rollback-1",
            "actor": "council-1",
            "decision": "APPROVED",
        },
        "approval_evidence": {
            "approval_id": "rollback-approval-1",
            "actor": "operator-1",
            "decision": "APPROVED",
        },
    })
    assert rollback["action"] == "rollback_staged"
    rb = rollback["config_version"]
    assert rb["state"] == "STAGED"
    assert rb["rollback_of_version_id"] == second["version_id"]
    assert rb["config"] == first["config"]
    assert rb["approval_id"] == "rollback-approval-1"


def test_cross_workspace_isolation():
    db = base_db()
    try:
        WorkforceVersionedChangeService(db).stage("ws2", "p1")
    except LookupError as exc:
        assert str(exc) == "optimization_proposal_not_found"
    else:
        raise AssertionError("cross-workspace proposal must be hidden")
