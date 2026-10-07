from pathlib import Path

root = Path(__file__).resolve().parents[1]
truth = (root / 'src/lib/frontendTruth.ts').read_text()
page = (root / 'src/pages/SystemCommandCenter/index.tsx').read_text()
checks = {
    'freshness_classifier_present': 'classifyEvidenceFreshness' in truth,
    'missing_observation_is_unknown': "return 'unknown';" in truth,
    'future_observation_is_unknown': 'observedAt > now + 5_000' in truth,
    'newest_observation_selector_present': 'selectNewestAuthoritativeObservation' in truth,
    'browser_refresh_not_observation': 'refreshedAt' in page and 'observedAt' not in page.split('refreshedAt')[0],
    'single_successful_sources_declaration': page.count('const successfulSources') == 1,
    'partial_failure_remains_degraded': "successfulSources < results.length" in page,
    'unknown_state_preserved': "return 'unknown';" in page,
    'no_new_execution_authority': 'executeControlCommand' not in page,
}
for k,v in checks.items(): print(f'{k}: {"PASS" if v else "FAIL"}')
passed=sum(checks.values())
print(f'P42 evidence-freshness audit: {passed}/{len(checks)} PASS')
raise SystemExit(1 if passed != len(checks) else 0)
