# P50 Session Contract

```text
control-login
  -> HttpOnly session
  -> /auth/session
  -> normalizeGatewaySession
  -> security projector
```

`status=active` means the gateway authenticated the session. It does not by
itself imply workspace authorization. Authorization readiness requires a trusted
role and at least one gateway-supplied scope. Workspace-scoped operations must
also have an authoritative workspace binding.

The browser never chooses the role or scopes and never adopts a workspace merely
because a UI action requested it.
