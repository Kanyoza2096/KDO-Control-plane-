from pathlib import Path

settings = Path('src/pages/Settings/index.tsx').read_text()
workspaces = Path('src/pages/Workspaces/index.tsx').read_text()

assert "useState(operatorRole || 'owner')" not in settings
assert "setOperatorRole(" not in settings
assert "Workspace switch blocked" in workspaces
assert "setWorkspaceId(id);" not in workspaces
assert "setCredentialSession(switched.session);" in workspaces  # success path hydrates authoritative session
assert "Local workspace set to" not in workspaces
print('P29 authorization-context integrity: PASS')
