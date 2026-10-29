# KDO Command Center P42 — Evidence Freshness

## Purpose
Prevent stale or browser-refreshed data from being represented as current authoritative observation.

## Rules
- `REFRESHED` means the browser fetched a response.
- `OBSERVED` requires backend-supplied observation time.
- Missing `observedAt` is `UNKNOWN`, never fresh.
- Future observation timestamps are `UNKNOWN`.
- Observations older than the configured freshness window are `STALE`.
- Stale authoritative evidence degrades the aggregate operator posture.
- Unknown evidence remains unknown; it does not become healthy.
- Source precedence is based on authoritative observation time, not browser arrival time.
- Freshness never grants mutation authority; governed commands still revalidate session, policy, lifecycle, and evidence.

## P42 invariant
> A newer browser refresh cannot outrank an older backend observation merely because it arrived later in the browser.
