from types import SimpleNamespace
import pytest
from services.v316_workforce_economics import WorkforceEconomicsService

class Q:
    def __init__(self, rows): self.rows=rows
    def select(self,*a): return self
    def eq(self,*a): return self
    def limit(self,*a): return self
    def execute(self): return SimpleNamespace(data=self.rows)
class DB:
    def __init__(self, tables): self.tables=tables
    def table(self,name): return Q(self.tables.get(name,[]))

def db():
    return DB({
      'agent_identities':[{'agent_id':'a1','name':'Sales','status':'active','declared_capabilities':['crm.followup']}],
      'agent_worker_runtime':[{'agent_id':'a1','state':'ready'}],
      'agent_budgets':[{'budget_id':'b1','agent_id':'a1','status':'active','max_actions':10,'used_actions':2,'reserved_actions':1,'max_cost':20,'used_cost':3,'reserved_cost':2,'max_risk_units':8,'used_risk_units':1,'reserved_risk_units':1}],
      'workforce_skill_candidates':[{'assigned_agent_id':'a1','certification_state':'CERTIFIED'}],
    })

def test_overview_is_workspace_scoped_and_advisory():
    x=WorkforceEconomicsService(db()).overview('ws1')
    assert x['count']==1 and x['workers'][0]['remaining']['actions']==7
    assert x['authority']['budget_reserved'] is False

def test_admission_blocks_uncertified_or_over_budget():
    x=WorkforceEconomicsService(db()).evaluate('ws1', capability='crm.followup', estimated_actions=8, estimated_cost=30)
    assert x['workers'][0]['admission']=='BLOCKED'
    assert 'action_budget_insufficient' in x['workers'][0]['reasons']
    assert 'cost_budget_insufficient' in x['workers'][0]['reasons']

def test_negative_estimate_rejected():
    with pytest.raises(ValueError): WorkforceEconomicsService(db()).evaluate('ws1', estimated_actions=-1)

def test_capability_mismatch_blocks():
    x=WorkforceEconomicsService(db()).evaluate('ws1', capability='email.send')
    assert 'capability_not_declared' in x['workers'][0]['reasons']
