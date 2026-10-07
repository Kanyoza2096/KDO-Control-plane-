#!/usr/bin/env python3
"""P35 static audit: command replay/concurrency safety at the frontend boundary."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
control = (ROOT / 'src/lib/controlPlaneCommands.ts').read_text()
api = (ROOT / 'src/lib/apiClient.ts').read_text()
errors=[]
checks=[]

def check(name, ok, detail=''):
    checks.append((name, bool(ok), detail))
    if not ok: errors.append(f'{name}: {detail}')

check('in-memory in-flight guard', 'IN_FLIGHT_COMMANDS = new Set<string>()' in control)
check('duplicate dispatch blocked', 'command already in progress; duplicate dispatch blocked' in control)
check('authoritative workspace flight key', 'commandFlightKey(def.id, session.workspaceId)' in control)
check('flight cleanup finally', 'IN_FLIGHT_COMMANDS.delete(activeFlightKey)' in control and 'finally' in control)
check('server idempotency header', 'Idempotency-Key' in api and 'executeControlCommand' in api)
check('no page direct low-level dispatch', not any('api.executeControlCommand(' in p.read_text(errors='ignore') for p in (ROOT/'src/pages').rglob('*.tsx')))
check('no page direct mutation wrappers', not re.search(r'\bapi\.(checkCirculation|healBlockage|understandBusiness|planBusiness|provisionBusiness|activateBusiness|executeFailureScenario|recoverFailureRun|verifyFailureRun|addGuardianBlocklistIp|removeGuardianBlocklistIp|scanGuardian|triggerSecurityScan|analyzePostQuality|applyDreamInsight|runMetaDiagnose|runMetaHeal|resolveMetaIncident|approveDirectorTask|rejectDirectorTask|triggerWorkflow|pauseWorkflow|createPost|deletePost|aiChat|generateImage|revokeKey|stepAutonomousLoop|resetCircuitBreaker|setAutonomyMode|setLockdownMode)\s*\(', '\n'.join(p.read_text(errors='ignore') for p in (ROOT/'src/pages').rglob('*.tsx'))))

print('P35 COMMAND REPLAY AUDIT')
for name,ok,detail in checks:
    print(('PASS' if ok else 'FAIL'), '-', name, (f'| {detail}' if detail else ''))
print(f'{sum(ok for _,ok,_ in checks)}/{len(checks)} checks passed')
if errors:
    raise SystemExit('\n'.join(errors))
