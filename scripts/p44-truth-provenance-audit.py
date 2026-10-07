from pathlib import Path
root = Path(__file__).resolve().parents[1]
lib = root / 'src/lib/truthProvenance.ts'
page = root / 'src/pages/SystemCommandCenter/index.tsx'
assert lib.exists() and page.exists()
a = lib.read_text()
b = page.read_text()
checks = {
    'provenance_builder': 'buildTruthProvenance' in a,
    'backend_observation_time_only': 'Browser refresh time is intentionally not used' in a,
    'fingerprint_required_for_usable_truth': 'Boolean(provenance.evidenceFingerprint)' in a,
    'fresh_stale_unknown': all(x in a for x in ['FRESH', 'STALE', 'UNKNOWN']),
    'system_page_projects_provenance': 'snapshot.provenance.map' in b,
    'evidence_fingerprint_visible': 'evidenceFingerprint' in b,
    'no_local_authority_selection': 'provenanceIsUsable' not in b,
}
for k,v in checks.items(): print(f'{k}: {"PASS" if v else "FAIL"}')
if not all(checks.values()): raise SystemExit(1)
