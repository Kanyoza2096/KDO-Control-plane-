#!/usr/bin/env python3
"""P32 static regression checks for authoritative session-context closure."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"

def read(rel): return (SRC / rel).read_text(errors="ignore")

store = read("store/useStore.ts")
settings = read("pages/Settings/index.tsx")
security = read("pages/Settings/SecurityConnectionPanel.tsx")
workspaces = read("pages/Workspaces/index.tsx")
login = read("pages/Auth/LoginPage.tsx")
all_src = "\n".join(p.read_text(errors="ignore") for p in SRC.rglob("*.ts*"))

checks = [
    ("public client workspace mutator removed", "setWorkspaceId:" not in store),
    ("settings hydrates complete authoritative session", "setCredentialSession(switched.session)" in settings),
    ("security settings hydrates complete authoritative session", "setCredentialSession(switched.session)" in security),
    ("workspace activation hydrates complete authoritative session", "setCredentialSession(switched.session)" in workspaces),
    ("workspace activation has no client-only mutation", "setWorkspaceId(id)" not in workspaces),
    ("login has no browser-supplied workspace authority field", "Workspace ID (optional)" not in login and "const [workspaceId, setWorkspaceId]" not in login),
    ("no browser workspace persistence", not re.search(r"(?:getItem|setItem)\(\s*['\"]workspace_id", all_src)),
    ("no browser credential persistence", not re.search(r"(?:getItem|setItem)\([^\n]*(?:token|access_token|refresh_token|bearer|credential)", all_src, re.I)),
]
for name, ok in checks:
    print(f"{name}: {'PASS' if ok else 'FAIL'}")
if not all(ok for _, ok in checks): raise SystemExit(1)
print(f"P32 session-context closure: {len(checks)}/{len(checks)} PASS")
