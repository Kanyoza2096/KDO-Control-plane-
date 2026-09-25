from types import SimpleNamespace
from services.v315_workforce_certification import WorkforceCertificationService
class Q:
 def __init__(self,db,t): self.db=db; self.t=t; self.f=[]
 def select(self,*a): return self
 def eq(self,k,v): self.f.append((k,v)); return self
 def limit(self,*a): return self
 def execute(self): return SimpleNamespace(data=[r for r in self.db.tables.get(self.t,[]) if all(r.get(k)==v for k,v in self.f)])
class DB:
 def __init__(self): self.tables={}
 def table(self,n): return Q(self,n)
def test_worker_dossier_fails_closed_to_not_proven(monkeypatch):
 db=DB(); db.tables['agent_identities']=[{'workspace_id':'ws1','agent_id':'a1','status':'active'}]; db.tables['agent_worker_runtime']=[{'workspace_id':'ws1','agent_id':'a1'}];
 for t in ['agent_autonomous_runs','workforce_skill_candidates','agent_coordination_requests']: db.tables[t]=[]
 import services.v315_workforce_certification as m
 class F:
  status=type('S',(),{'value':'NOT_PROVEN'})
  findings=()
 monkeypatch.setattr(m,'run_offline_certification',lambda root: F())
 out=WorkforceCertificationService(db).dossier('ws1','a1')
 assert out['certification']=='NOT_PROVEN'; assert out['authority']['authority_granted'] is False; assert out['authority']['promotion_allowed'] is False
def test_cross_tenant_worker_not_found(monkeypatch):
 db=DB(); db.tables['agent_identities']=[{'workspace_id':'ws1','agent_id':'a1','status':'active'}]
 monkeypatch.setattr('services.v315_workforce_certification.run_offline_certification',lambda root: type('F',(),{'status':type('S',(),{'value':'NOT_PROVEN'}),'findings':()})())
 try: WorkforceCertificationService(db).dossier('ws2','a1'); assert False
 except KeyError as e: assert str(e).strip("'")=='worker_not_found'
