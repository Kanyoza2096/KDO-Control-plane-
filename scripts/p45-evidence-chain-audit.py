from pathlib import Path

root = Path(__file__).resolve().parents[1]
util = root / 'src/lib/evidenceChain.ts'
page = root / 'src/pages/SystemCommandCenter/index.tsx'
checks = {
    'evidence_chain_utility': util.exists(),
    'provenance_input': 'TruthProvenance[]' in util.read_text(),
    'conflict_input': 'TruthConflict' in util.read_text(),
    'projection_boundary': 'projection, not execution authority' in util.read_text(),
    'system_surface_uses_chain': 'buildEvidenceChain' in page.read_text(),
    'no_new_dispatcher': 'executeControlCommand' not in util.read_text(),
}
for name, ok in checks.items():
    print(f"{name}: {'PASS' if ok else 'FAIL'}")
if not all(checks.values()): raise SystemExit(1)
print(f"P45 evidence-chain audit: {sum(checks.values())}/{len(checks)} PASS")
