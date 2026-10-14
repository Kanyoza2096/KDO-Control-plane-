# Command Center RBAC Integration — R1

The Command Center no longer authenticates humans against KCPG environment-backed
control credentials.

- Login uses the configured identity provider through `signInForGateway()`.
- The resulting identity credential is exchanged at `/auth/session`.
- KCPG resolves the user's workspace membership and role.
- KCPG derives scopes from the role policy.
- Workspace switching sends the identity credential and requested workspace so
  KDO re-resolves membership and role for the target workspace.
- The browser never submits a role or scope set.

The Supabase credential is held in runtime memory for the current browser session
and is not written into the Command Center's local auth-token storage.
