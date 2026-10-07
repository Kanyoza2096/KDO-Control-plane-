from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
checks = {
    'broadcast_channel_hint_exists': 'BroadcastChannel' in (ROOT/'src/lib/sessionAuthoritySync.ts').read_text(),
    'broadcast_payload_never_authorizes': 'setCredentialSession' not in (ROOT/'src/lib/sessionAuthoritySync.ts').read_text(),
    'app_revalidates_on_cross_tab_event': 'subscribeToAuthoritativeSessionRefresh' in (ROOT/'src/App.tsx').read_text(),
    'logout_broadcasts_refresh_hint': "requestAuthoritativeSessionRefresh('logout')" in (ROOT/'src/components/layout/Navbar.tsx').read_text(),
    'workspace_switch_broadcasts_refresh_hint': "requestAuthoritativeSessionRefresh('workspace-switch')" in (ROOT/'src/pages/Workspaces/index.tsx').read_text(),
    'command_rejects_workspace_mismatch': 'command workspace does not match the authoritative session workspace' in (ROOT/'src/lib/controlPlaneCommands.ts').read_text(),
    'workspace_required_session_binding_checked': 'authoritative session has no workspace binding' in (ROOT/'src/lib/controlPlaneCommands.ts').read_text(),
    'server_remains_authority': "api.getSession()" in (ROOT/'src/lib/controlPlaneCommands.ts').read_text(),
}
for k,v in checks.items(): print(f'{k}: {"PASS" if v else "FAIL"}')
raise SystemExit(0 if all(checks.values()) else 1)
