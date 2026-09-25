from __future__ import annotations
from types import SimpleNamespace
import pytest

from services.v71_1_agent_identity import AgentIdentityRegistry
from services.v71_2_agent_capability_permissions import AgentCapabilityPermissionRegistry
from services.v313_multi_worker_coordination import MultiWorkerCoordinationService


class FakeQuery:
    def __init__(self, db, table): self.db=db; self.table=table
    def select(self, *_): return self
    def eq(self, k, v): self.filters=(k,v); return self
    def order(self, *_args, **_kwargs): return self
    def limit(self, *_): return self
    def insert(self, payload): self.payload=payload; return self
    def update(self, payload): self.payload=payload; return self
    def execute(self):
        if hasattr(self, 'payload'):
            self.db.rows.append(dict(self.payload)); return SimpleNamespace(data=self.db.rows)
        rows=[r for r in self.db.rows if not hasattr(self,'filters') or r.get(self.filters[0])==self.filters[1]]
        return SimpleNamespace(data=rows)

class FakeDB:
    def __init__(self): self.rows=[]
    def table(self, name): return FakeQuery(self, name)

class Runtime:
    def __init__(self, registry): self.registry=registry
    def workspace_runtime(self, ws): return {'multi_agent_coordination': self.registry}


def setup():
    ids = AgentIdentityRegistry("ws-1")
    for aid in ("a1", "a2"):
        ids.register(agent_id=aid, name=aid, purpose="work", declared_capabilities=("crm.read", "notify"))
        ids.transition(agent_id=aid, status=__import__("services.v71_1_agent_identity", fromlist=["AgentStatus"]).AgentStatus.ACTIVE)
    perms = AgentCapabilityPermissionRegistry("ws-1", ids)
    perms.grant(permission_id="p1", agent_id="a2", capability="crm.read", scope={"workspace_id": "ws-1"})
    from services.v71_8_multi_agent_coordination import MultiAgentCoordinationRegistry
    return MultiAgentCoordinationRegistry("ws-1", ids, perms)


def test_create_is_durable_and_no_authority():
    registry=setup(); db=FakeDB(); service=MultiWorkerCoordinationService(db,Runtime(registry))
    out=service.create(workspace_id='ws-1', coordination_id='c1', coordinator_agent_id='a1', target_agent_id='a2', objective='Qualify new lead', tasks=[{'task_id':'t1','title':'Inspect CRM lead','capability':'crm.read'}])
    assert out['authority_granted'] is False
    assert out['execution_requested'] is False
    assert db.rows and db.rows[0]['workspace_id']=='ws-1'


def test_cross_tenant_workspace_is_not_accepted():
    registry=setup(); db=FakeDB(); service=MultiWorkerCoordinationService(db,Runtime(registry))
    with pytest.raises(ValueError):
        service.create(workspace_id='ws-2', coordination_id='c1', coordinator_agent_id='a1', target_agent_id='a2', objective='x', tasks=[{'task_id':'t1','title':'x','capability':'crm.read'}])
