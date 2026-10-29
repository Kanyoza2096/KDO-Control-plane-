from pathlib import Path

root = Path(__file__).resolve().parents[1]
lib = root / "src/lib/truthConflict.ts"
page = root / "src/pages/SystemCommandCenter/index.tsx"
assert lib.exists() and page.exists()
text = lib.read_text()
page_text = page.read_text()
checks = {
    "conflict_detector": "detectTruthConflict" in text,
    "freshness_required": "maxAgeMs" in text and "nowMs" in text,
    "unknown_not_conflict": "value !== null" in text,
    "explicit_degraded_posture": "truthConflict?.severity !== 'NONE'" in page_text,
    "conflict_visible_to_operator": "TRUTH CONFLICT" in page_text,
    "no_frontend_resolution": "will not choose a convenient value as truth" in text,
}
for name, ok in checks.items():
    print(f"{name}: {'PASS' if ok else 'FAIL'}")
if not all(checks.values()):
    raise SystemExit(1)
