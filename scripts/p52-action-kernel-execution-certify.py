from pathlib import Path
import re, sys
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'src'
PAGES=SRC/'pages'
checks=[]

def check(name, ok):
    checks.append((name, bool(ok)))

files=list(SRC.rglob('*.ts'))+list(SRC.rglob('*.tsx'))
page_files=list(PAGES.rglob('*.tsx'))
all_text='\n'.join(p.read_text(errors='ignore') for p in files)
page_text='\n'.join(p.read_text(errors='ignore') for p in page_files)

check('page_count_243_plus', len(page_files)>=243)
check('no_page_direct_executeControlCommand', 'api.executeControlCommand' not in page_text)
check('no_component_direct_executeControlCommand', 'api.executeControlCommand' not in '\n'.join(p.read_text(errors='ignore') for p in (SRC/'components').rglob('*.tsx')))
check('dispatcher_not_exposed_on_api_object', re.search(r'executeControlCommand,', (SRC/'lib/apiClient.ts').read_text()) is None)
check('governed_pipeline_owns_dispatch', 'dispatchGovernedCommand(def.id, payload, intentId)' in (SRC/'lib/controlPlaneCommands.ts').read_text())
check('intent_id_created_before_dispatch', re.search(r'const intentId = `intent-\$\{crypto\.randomUUID\(\)\}`;', (SRC/'lib/controlPlaneCommands.ts').read_text()) is not None)
check('idempotency_key_transport', "'Idempotency-Key': idempotencyKey" in (SRC/'lib/apiClient.ts').read_text())
check('transaction_identity_reconciled', 'normalized.commandId !== def.id' in (SRC/'lib/controlPlaneCommands.ts').read_text() and 'normalized.workspaceId !== state.workspaceId' in (SRC/'lib/controlPlaneCommands.ts').read_text())
check('no_frontend_provider_execution', not re.search(r'(?i)(provider\s*\.\s*(execute|dispatch|invoke)|execute[_-]?provider|call[_-]?provider)', page_text))
check('ack_not_completion', 'Dispatch acknowledgement is not proof of completion' in (SRC/'lib/controlPlaneCommands.ts').read_text())

for n,ok in checks: print(f'{n}: {"PASS" if ok else "FAIL"}')
print(f'TOTAL: {sum(ok for _,ok in checks)}/{len(checks)}')
sys.exit(0 if all(ok for _,ok in checks) else 1)
