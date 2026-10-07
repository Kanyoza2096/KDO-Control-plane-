# KDO Phase 49 — Frontend Security Hardening

## Scope
Frontend only. No gateway/backend modifications.

## Implemented
- Plain-text UI normalization with control-character and tag removal.
- HTTP(S)-only external URL validation with bounded URL length.
- Telemetry detail sanitization and credential-pattern redaction.
- Recursive redaction of sensitive object keys with bounded traversal.
- CSP policy builder including `object-src 'none'` and `frame-ancestors 'none'`.
- Explicit policy that authentication secrets must not be stored in UI preference storage.

## Security coverage
XSS: untrusted values are intended to be rendered as text, not HTML.
Unsafe URLs: dangerous schemes such as `javascript:` are rejected.
Sensitive-data exposure: common credential fields and bearer/token patterns are redacted from telemetry.
Clickjacking: CSP policy emits `frame-ancestors 'none'`.

## Deployment requirement
CSP, HSTS, frame protections, and related response headers must be enforced by the trusted server/CDN boundary. Client code cannot enforce HTTP response headers by itself.

## Complexity
String helpers are O(n) in bounded input length. Object redaction is O(N) over bounded keys/arrays/depth.

## Production gate
Dependency audit, static analysis, CSP report-only rollout, XSS/URL regression corpus, telemetry redaction tests, storage inspection, clickjacking tests, and production-header verification.
