from services.v319_workforce_optimization_simulation import WorkforceOptimizationSimulationService


class Result:
    def __init__(self, data): self.data = data


class Query:
    def __init__(self, db, table):
        self.db, self.table_name, self.filters, self.limit_n = db, table, [], None
    def select(self, *_): return self
    def eq(self, key, value): self.filters.append((key, value)); return self
    def limit(self, n): self.limit_n = n; return self
    def order(self, *_args, **_kwargs): return self
    def _rows(self):
        rows = list(self.db.tables.get(self.table_name, []))
        for k, v in self.filters: rows = [r for r in rows if str(r.get(k)) == str(v)]
        return rows[:self.limit_n] if self.limit_n else rows
    def execute(self): return Result(self._rows())
    def update(self, values):
        for row in self._rows(): row.update(values)
        return self
    def upsert(self, row, on_conflict=None):
        self.db.tables.setdefault(self.table_name, [])
        key = (row.get("workspace_id"), row.get("simulation_id"))
        existing = next((r for r in self.db.tables[self.table_name] if (r.get("workspace_id"), r.get("simulation_id")) == key), None)
        if existing: existing.update(row); out = existing
        else: self.db.tables[self.table_name].append(dict(row)); out = row
        self._saved = [out]; return self


class DB:
    def __init__(self, tables): self.tables = tables
    def table(self, name): return Query(self, name)


def base_db():
    return DB({
        "workforce_optimization_change_proposals": [{
            "workspace_id": "ws1", "proposal_id": "p1", "candidate_id": "c1",
            "state": "PROPOSAL_READY", "fingerprint": "fp1",
            "change_spec": {"target_agent_id": "a1", "causal_claim": "association_only", "proposed_change": {}},
        }],
        "workforce_optimization_candidates": [{"workspace_id": "ws1", "candidate_id": "c1", "simulation_state": "NOT_RUN"}],
        "agent_identities": [{"workspace_id": "ws1", "agent_id": "a1", "status": "active"}],
        "agent_worker_runtime": [{"workspace_id": "ws1", "agent_id": "a1"}],
        "workforce_skill_candidates": [{"workspace_id": "ws1", "assigned_agent_id": "a1", "certification_state": "CERTIFIED"}],
        "agent_budgets": [{"workspace_id": "ws1", "agent_id": "a1", "status": "active"}],
        "workforce_optimization_simulations": [],
    })


def test_simulation_is_authoritative_evidence_without_authority():
    db = base_db()
    result = WorkforceOptimizationSimulationService(db).simulate("ws1", "p1")
    assert result["version"] == "v3.19"
    assert result["decision"] == "READY_FOR_GOVERNANCE"
    assert result["authority"]["approval_granted"] is False
    assert result["authority"]["configuration_mutation_allowed"] is False
    assert len(db.tables["workforce_optimization_simulations"]) == 1
    assert db.tables["workforce_optimization_candidates"][0]["simulation_state"] == "READY_FOR_GOVERNANCE"


def test_cross_workspace_proposal_is_not_visible():
    db = base_db()
    try:
        WorkforceOptimizationSimulationService(db).simulate("ws2", "p1")
    except LookupError as exc:
        assert str(exc) == "optimization_proposal_not_found"
    else:
        raise AssertionError("cross-workspace proposal must be hidden")


def test_missing_certification_blocks_simulation():
    db = base_db()
    db.tables["workforce_skill_candidates"][0]["certification_state"] = "CANDIDATE"
    result = WorkforceOptimizationSimulationService(db).simulate("ws1", "p1")
    assert result["decision"] == "BLOCKED"
    assert any(x["gate"] == "worker_certification" and x["state"] == "BLOCKED" for x in result["simulation"]["evidence"])
