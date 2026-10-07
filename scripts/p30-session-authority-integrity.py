#!/usr/bin/env python3
"""Static P30 regression checks for session/security-context authority."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
FILES = list(SRC.rglob("*.ts")) + list(SRC.rglob("*.tsx"))
TEXT = "\n".join(p.read_text(errors="ignore") for p in FILES)

checks = []

def check(name, ok):
    checks.append((name, bool(ok)))

store = (SRC / "store" / "useStore.ts").read_text(errors="ignore")
check("workspace context is not hydrated from browser storage", "workspaceId: safeStorage.getItem('workspace_id'" not in store)
check("workspace context is not persisted by setWorkspaceId", "safeStorage.setItem('workspace_id', id)" not in store)
check("client role mutator removed", "setOperatorRole:" not in store)
check("security context starts least privilege", "operatorRole: 'viewer'" in store)

check("no persisted workspace reads", not re.search(r"(?:getItem|setItem)\(\s*['\"]workspace_id", TEXT))
check("no persisted bearer/access credentials", not re.search(r"(?:getItem|setItem)\([^\n]*(?:token|access_token|refresh_token|bearer|credential)", TEXT, re.I))
check("no page-level direct control-command transport", not any(
    "api.executeControlCommand(" in p.read_text(errors="ignore")
    for p in (SRC / "pages").rglob("*.ts*")))
check("operator fallback is least privilege", "|| 'operator'" not in (SRC / "hooks" / "useOperatorGate.ts").read_text(errors="ignore"))

for name, ok in checks:
    print(f"{name}: {'PASS' if ok else 'FAIL'}")

if not all(ok for _, ok in checks):
    raise SystemExit(1)
print(f"P30 session-authority integrity: {len(checks)}/{len(checks)} PASS")
