import hashlib
import json
from types import SimpleNamespace

import pytest

from services.v312_learning_by_demonstration import LearningByDemonstrationService, redact_sensitive


class FakeQuery:
    def __init__(self, db, table): self.db, self.table_name = db, table; self.filters = {}
    def select(self, *_): return self
    def eq(self, key, value): self.filters[key] = value; return self
    def order(self, *_args, **_kwargs): return self
    def limit(self, *_): return self
    def insert(self, row): self.db.rows.setdefault(self.table_name, []).append(row); return self
    def update(self, patch): self.db.pending_update = patch; return self
    def execute(self):
        if self.db.pending_update is not None and self.table_name == 'workforce_skill_candidates':
            for row in self.db.rows.get(self.table_name, []):
                if all(row.get(k) == v for k, v in self.filters.items()): row.update(self.db.pending_update)
            self.db.pending_update = None
        rows=[r for r in self.db.rows.get(self.table_name, []) if all(r.get(k)==v for k,v in self.filters.items())]
        return SimpleNamespace(data=rows)

class FakeDB:
    def __init__(self): self.rows={}; self.pending_update=None
    def table(self, name): return FakeQuery(self, name)


def test_sensitive_fields_are_redacted():
    value = redact_sensitive({'token':'abc','nested':{'password':'pw','message':'ok'},'authorization':'Bearer x'})
    assert value == {'token':'[REDACTED]','nested':{'password':'[REDACTED]','message':'ok'},'authorization':'[REDACTED]'}


def test_capture_creates_evidence_and_candidate_without_authority():
    db=FakeDB(); svc=LearningByDemonstrationService(db)
    result=svc.capture(workspace_id='ws-a', title='Lead follow-up', description='', source_type='human', source_actor_id='user-a', action_sequence=[{'action_type':'crm_add_contact','parameters':{'name':'A','api_token':'secret'}}])
    assert result['authority_granted'] is False
    assert db.rows['workforce_demonstrations'][0]['action_sequence'][0]['parameters']['api_token'] == '[REDACTED]'
    assert db.rows['workforce_skill_candidates'][0]['authority_granted'] is False


def test_validation_is_tenant_scoped_and_does_not_execute():
    db=FakeDB(); svc=LearningByDemonstrationService(db)
    result=svc.capture(workspace_id='ws-a', title='Follow-up', description='', source_type='human', source_actor_id='u', action_sequence=[{'action_type':'unknown_action','parameters':{}}])
    out=svc.validate_skill('ws-a', result['skill_candidate_id'])
    assert out['validation_state'] == 'UNKNOWN'
    assert out['execution_invoked'] is False
    with pytest.raises(KeyError): svc.validate_skill('ws-b', result['skill_candidate_id'])


def test_malformed_sequence_rejected():
    db=FakeDB(); svc=LearningByDemonstrationService(db)
    with pytest.raises(ValueError):
        svc.capture(workspace_id='ws-a', title='bad', description='', source_type='human', source_actor_id='u', action_sequence=[{'parameters':{}}])
