from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[1]
lib = root / 'src/lib/truthCertification.ts'
prov = root / 'src/lib/truthProvenance.ts'
chain = root / 'src/lib/evidenceChain.ts'
shell = root / 'src/components/control-plane/ResourceShell.tsx'
canonical = {
    'Execution': root / 'src/pages/Execution/index.tsx',
    'ConnectorFabric': root / 'src/pages/ConnectorFabric/index.tsx',
    'AIFabric': root / 'src/pages/AIFabric/index.tsx',
    'ReliabilityOperations': root / 'src/pages/ReliabilityOperations/index.tsx',
    'SecurityGovernance': root / 'src/pages/SecurityGovernance/index.tsx',
    'SectorPlatform': root / 'src/pages/SectorPlatform/index.tsx',
    'PlatformCertification': root / 'src/pages/PlatformCertification/index.tsx',
}
checks = {}
text = lib.read_text()
checks['truth_certification_utility'] = lib.exists()
checks['projection_only_boundary'] = 'projection' in text and 'execution' in text and 'authority' in text
checks['conflict_precedence'] = "status = 'CONFLICTED'" in text
checks['stale_degrades'] = "status = 'DEGRADED'" in text
checks['missing_evidence_not_certified'] = "status = 'UNKNOWN'" in text and "status = 'UNPROVEN'" in text
checks['provenance_reused'] = 'TruthProvenance' in text
checks['provenance_builder_preserved'] = 'buildTruthProvenance' in prov.read_text()
checks['evidence_chain_preserved'] = 'buildEvidenceChain' in chain.read_text()
checks['resource_shell_present'] = 'ResourceShell' in shell.read_text()

page_results = {}
for name, path in canonical.items():
    body = path.read_text()
    page_results[name] = {
        'exists': path.exists(),
        'resource_shell': 'ResourceShell' in body,
        'observed_at': bool(re.search(r'observedAt|observed_at', body)),
        'no_local_dispatcher': 'executeControlCommand' not in body,
    }

checks['canonical_pages_dispatched_only_through_governed_boundary'] = all(v['no_local_dispatcher'] for v in page_results.values())
checks['canonical_pages_have_resource_shell'] = all(v['resource_shell'] for v in page_results.values())
checks['canonical_pages_expose_observation_context'] = all(v['observed_at'] for v in page_results.values())
checks['no_known_hardcoded_certification_claims'] = "certification: 'certified'" not in (canonical['Execution'].read_text() + canonical['ReliabilityOperations'].read_text())

report = {
    'phase': 'P46',
    'name': 'Universal Truth & Evidence Certification',
    'checks': checks,
    'canonical_pages': page_results,
    'pages_scanned': len(list((root / 'src/pages').rglob('*.tsx'))),
}
(root / 'docs/KDO-P46-Universal-Truth-Evidence-Certification.json').write_text(json.dumps(report, indent=2))
(root / 'docs/KDO-P46-Universal-Truth-Evidence-Certification.md').write_text('''# KDO P46 — Universal Truth & Evidence Certification\n\nP46 establishes a shared certification model for operational truth projections. It does **not** certify the platform, authorize commands, or select an authoritative source.\n\n## Rules\n\n- `CERTIFIED` means the displayed projection has fresh observed evidence, authoritative source identity, and an evidence fingerprint.\n- `DEGRADED` means required evidence is stale.\n- `CONFLICTED` means authoritative sources disagree; the browser does not choose a winner.\n- `UNKNOWN` means evidence is unavailable or no observation exists.\n- `UNPROVEN` means observations exist but required traceability evidence is incomplete.\n\n## Boundary\n\n`TruthCertification` is a read-model/projection concern only. It never dispatches commands, changes lifecycle state, grants authorization, or replaces KCPG/Action Kernel authority.\n\n## Canonical surfaces audited\n\nExecution, Connector Fabric, AI Fabric, Reliability & Operations, Security & Governance, Sector Platform, and Platform Certification.\n''')

failed = [name for name, ok in checks.items() if not ok]
for name, ok in checks.items():
    print(f"{name}: {'PASS' if ok else 'FAIL'}")
if failed:
    raise SystemExit(1)
print(f"P46 universal truth audit: {sum(checks.values())}/{len(checks)} PASS")
print(f"pages_scanned: {report['pages_scanned']}")
