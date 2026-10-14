from pathlib import Path

root = Path(__file__).resolve().parents[1]
page = (root / 'src/pages/SystemCommandCenter/index.tsx').read_text()
checks = {
    'no_health_presence_implies_degraded': "snapshot.health) return 'degraded'" not in page,
    'degraded_precedence': "if (states.includes('degraded')) return 'degraded';" in page,
    'multi_source_live_threshold': "states.filter((state) => state === 'live').length >= 2" in page,
    'all_sources_unknown_safe': "return 'unknown';" in page,
    'partial_source_warning': 'authoritative source(s) were unavailable' in page,
    'source_availability_projection': 'sourceAvailability' in page,
    'unknown_not_healthy': 'KDO is not manufacturing a healthy state' in page,
    'no_new_execution_authority': 'executeControlCommand' not in page,
    'read_only_command_center': 'setCurrentPage' in page,
}
failed = [k for k,v in checks.items() if not v]
for k,v in checks.items(): print(f'{k}: {"PASS" if v else "FAIL"}')
print(f'P41 partial-truth audit: {len(checks)-len(failed)}/{len(checks)} PASS')
raise SystemExit(1 if failed else 0)
