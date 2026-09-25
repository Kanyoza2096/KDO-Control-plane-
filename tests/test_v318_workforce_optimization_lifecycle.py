from services.v318_workforce_optimization_lifecycle import WorkforceOptimizationLifecycleService


def test_service_requires_durable_store():
    try:
        WorkforceOptimizationLifecycleService(None)
    except RuntimeError as exc:
        assert str(exc) == "durable_workforce_optimization_lifecycle_store_required"
    else:
        raise AssertionError("expected durable store requirement")


def test_version_is_v318():
    assert WorkforceOptimizationLifecycleService.VERSION == "v3.18"
