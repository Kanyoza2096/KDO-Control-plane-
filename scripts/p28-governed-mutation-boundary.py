from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
page = (ROOT / 'src/pages/FailureRecoveryLab/index.tsx').read_text()
commands = (ROOT / 'src/lib/controlPlaneCommands.ts').read_text()

required = [
    "runGovernedCommand('failure.scenario.execute'",
    "runGovernedCommand('failure.run.recover'",
    "runGovernedCommand('failure.run.verify'",
]
for token in required:
    assert token in page, token
for token in ["failure.scenario.execute", "failure.run.recover", "failure.run.verify"]:
    assert token in commands, token
assert "api.executeFailureScenario(" not in page
assert "api.recoverFailureRun(" not in page
assert "api.verifyFailureRun(" not in page
print('P28 governed mutation boundary: PASS')
