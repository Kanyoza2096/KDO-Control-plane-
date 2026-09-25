import asyncio

import pytest

import core.autonomous_loop as autonomous_module
from services.v71_16_autonomous_loop_workforce_bridge import AutonomousLoopWorkforceBridge


class _FakeLoop:
    def __init__(self, **kwargs):
        self.started = False

    async def start(self):
        self.started = True


def test_autonomous_loop_can_be_constructed_without_starting():
    previous = autonomous_module._autonomous_loop
    autonomous_module._autonomous_loop = None
    original = autonomous_module.AutonomousLoop
    try:
        autonomous_module.AutonomousLoop = _FakeLoop
        loop = asyncio.run(autonomous_module.init_autonomous_loop(start_immediately=False))
        assert loop.started is False
    finally:
        autonomous_module._autonomous_loop = previous
        autonomous_module.AutonomousLoop = original


def test_workforce_bridge_status_remains_governance_only():
    bridge = AutonomousLoopWorkforceBridge(production_runtime=object())
    status = bridge.status()
    assert status["authority_granted_by_bridge"] is False
    assert status["execution_requested_by_bridge"] is False
    assert status["parallel_execution_plane"] is False
    assert status["startup_binding"] == "lifecycle_bound_before_loop_start"
