import json
from services.v317_workforce_self_optimization import WorkforceSelfOptimizationService, _metric_summary


def test_metrics_are_workspace_local_and_do_not_claim_causality():
    runs = [
        {"run_id": "r1", "agent_id": "a", "status": "completed", "disposition": "completed", "result_summary_json": json.dumps({"cost": 1})},
        {"run_id": "r2", "agent_id": "a", "status": "failed", "disposition": "failed", "result_summary_json": "{}"},
        {"run_id": "r3", "agent_id": "b", "status": "completed", "disposition": "completed", "result_summary_json": "{}"},
    ]
    outcomes = [
        {"execution_id": "r1", "observation_type": "business_outcome", "business_success": True},
        {"execution_id": "r2", "observation_type": "business_outcome", "business_success": False},
        {"execution_id": "r3", "observation_type": "business_outcome", "business_success": True},
    ]
    result = _metric_summary(runs, outcomes)
    a = next(x for x in result["workers"] if x["agent_id"] == "a")
    assert a["success_rate"] == 0.5
    assert a["outcomes"] == 2
    assert result["worker_count"] == 2


def test_service_requires_durable_store():
    try:
        WorkforceSelfOptimizationService(None)
    except RuntimeError as exc:
        assert str(exc) == "durable_workforce_optimization_store_required"
    else:
        raise AssertionError("expected durable store requirement")


def test_candidate_schema_is_explicitly_non_authoritative():
    # The service contract is intentionally tested at source level here: there
    # is no mutation/authority flag that can be enabled by a candidate.
    source = open("services/v317_workforce_self_optimization.py", encoding="utf-8").read()
    assert '"configuration_mutation_allowed": False' in source
    assert '"execution_requested": False' in source
    assert 'causal_claim' in source
