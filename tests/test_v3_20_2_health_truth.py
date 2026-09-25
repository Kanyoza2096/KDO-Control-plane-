from datetime import datetime, timezone

import pytest

from lifecycle import HealthReport, HealthStatus, ServiceHealthRegistry
from services.health_monitor_service import HealthMonitorService
from services.kcpg_event_bridge import KCPGEventBridge
from core.autonomous_content import AutonomousContentEngine


@pytest.mark.asyncio
async def test_health_registry_preserves_new_truth_states():
    registry = ServiceHealthRegistry()

    class Provider:
        service_name = "optional"

        async def check_health_async(self):
            return {"status": "disabled", "reason": "intentionally not configured"}

    await registry.register(Provider())
    result = await registry.check_all()
    assert result["optional"].status is HealthStatus.DISABLED


@pytest.mark.asyncio
async def test_kcpg_bridge_reports_disabled_when_url_missing():
    bridge = KCPGEventBridge(event_bus=None)
    result = await bridge.health_check()
    assert result["status"] == "disabled"
    assert result["configured"] is False


@pytest.mark.asyncio
async def test_autonomous_content_has_real_runtime_health_contract():
    engine = AutonomousContentEngine()
    result = await engine.check_health_async()
    assert result.status is HealthStatus.UNHEALTHY
    assert result.service_name == "autonomous_content"


def test_health_monitor_snapshot_has_freshness_fields():
    monitor = HealthMonitorService()
    snapshot = monitor.get_health_snapshot()
    assert "evaluated_at" in snapshot
    assert "snapshot_age_seconds" in snapshot
    assert snapshot["services"] == {}


def test_health_report_serializes_truth_state():
    checked = datetime.now(timezone.utc)
    report = HealthReport(
        status=HealthStatus.TENANT_CONFIG_REQUIRED,
        service_name="facebook",
        checked_at=checked,
        metadata={"health_domain": "connector_configuration"},
    )
    payload = report.to_dict()
    assert payload["status"] == "tenant_config_required"
    assert payload["health_domain"] == "connector_configuration"
