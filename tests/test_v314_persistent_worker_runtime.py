from types import SimpleNamespace
import pytest
from services.v314_persistent_worker_runtime import PersistentWorkerRuntimeService

class Q:
    def __init__(self, db, table): self.db=db; self.table=table; self.filters=[]; self.payload=None
    def select(self,*a): return self
    def eq(self,k,v): self.filters.append((k,v)); return self
    def order(self,*a,**k): return self
    def limit(self,*a): return self
    def update(self,p): self.payload=p; return self
    def insert(self,p): self.payload=p; return self
    def execute(self):
        rows=self.db.tables.setdefault(self.table,[])
        if self.payload is not None:
            found=None
            for r in rows:
                if all(r.get(k)==v for k,v in self.filters): found=r; break
            if found: found.update(self.payload)
            else: rows.append(dict(self.payload))
            return SimpleNamespace(data=rows)
        out=[r for r in rows if all(r.get(k)==v for k,v in self.filters)]
        return SimpleNamespace(data=out)
class DB:
    def __init__(self): self.tables={}
    def table(self,n): return Q(self,n)

def setup():
    db=DB(); db.tables['agent_identities']=[{'workspace_id':'ws1','agent_id':'a1','name':'Sales','status':'active'}]
    db.tables['agent_autonomous_runs']=[]
    return db

def test_heartbeat_persists_and_never_grants_authority():
    db=setup(); s=PersistentWorkerRuntimeService(db)
    out=s.heartbeat('ws1','a1',runtime_state='WORKING',current_objective='follow up')
    assert out['health']=='HEALTHY'
    assert out['authority_granted'] is False
    assert out['execution_requested'] is False
    assert db.tables['agent_worker_runtime'][0]['workspace_id']=='ws1'

def test_cross_tenant_worker_is_not_found():
    db=setup(); s=PersistentWorkerRuntimeService(db)
    with pytest.raises(ValueError, match='worker_not_found'):
        s.snapshot('ws2','a1')

def test_inactive_worker_cannot_heartbeat():
    db=setup(); db.tables['agent_identities'][0]['status']='suspended'
    s=PersistentWorkerRuntimeService(db)
    with pytest.raises(ValueError, match='worker_not_active'):
        s.heartbeat('ws1','a1')
