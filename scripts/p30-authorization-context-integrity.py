#!/usr/bin/env python3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'

files = [*SRC.rglob('*.ts'), *SRC.rglob('*.tsx')]
text = '\n'.join(p.read_text(errors='ignore') for p in files)

assert 'localStorage.getItem(\'gateway_token\')' not in text
assert 'localStorage.setItem(\'gateway_token\'' not in text
assert 'localStorage.setItem("gateway_token"' not in text
assert 'api.switchWorkspace' in text
assert '/workspaces/${encodeURIComponent(id)}/switch' in text
assert 'session.workspaceId' in text

# Settings and Security Connection must not directly promote local workspace state.
for rel in ['src/pages/Settings/index.tsx', 'src/pages/Settings/SecurityConnectionPanel.tsx']:
    s = (ROOT / rel).read_text()
    assert 'setWorkspaceId(workspace)' not in s
    assert 'setWorkspaceId(localWorkspaceId.trim())' not in s

# Logout/disconnected session must fail closed to least privilege.
store = (ROOT / 'src/store/useStore.ts').read_text()
assert "const workspaceId = authenticated ? (session.workspaceId || '') : '';" in store
assert "const operatorRole = authenticated ? (session.role || 'viewer') : 'viewer';" in store

print('P30 authorization-context integrity: PASS')
