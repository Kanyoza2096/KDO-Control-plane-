from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
src = ROOT / 'src'
text = '\n'.join(p.read_text(errors='ignore') for p in src.rglob('*') if p.suffix in {'.ts','.tsx'})
checks = {
    'direct_page_executeControlCommand': not bool(re.search(r'src/pages/.*executeControlCommand\s*\(', text, re.S)),
    'legacy_business_mutation_removed': not bool(re.search(r'api\.(understandBusiness|planBusiness|provisionBusiness|activateBusiness)\s*\(', text)),
    'legacy_reconciliation_mutation_removed': not bool(re.search(r'api\.reconcileOutboxItem\s*\(', text)),
    'legacy_ai_chat_mutation_removed': not bool(re.search(r'api\.aiChat\s*\(', text)),
    'governed_business_present': all(x in text for x in ["runGovernedCommand('onboarding.understand'", "runGovernedCommand('onboarding.plan'", "runGovernedCommand('onboarding.provision'", "runGovernedCommand('workspace.activate'"]),
    'governed_reconciliation_present': "runGovernedCommand('outbox.item.reconcile'" in text,
    'governed_ai_present': "runGovernedCommand('ai.chat'" in text,
    'governed_transaction_approval_present': 'approveGovernedTransaction' in text and 'api.approveCommandTransaction' not in '\n'.join(Path(x).read_text(errors='ignore') for x in (ROOT / 'src/components').rglob('*.tsx')), 
}
for k,v in checks.items(): print(f'{k}: {"PASS" if v else "FAIL"}')
if not all(checks.values()): raise SystemExit(1)
print(f'P33 governed mutation surface: {len(checks)}/{len(checks)} PASS')
