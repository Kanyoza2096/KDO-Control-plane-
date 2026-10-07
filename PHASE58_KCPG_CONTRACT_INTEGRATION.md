# Phase 58 — KCPG Contract Integration Hardening

Frontend-only. KCPG remains the authoritative control-plane boundary and the Python organism remains behind it.

## Changes
- Centralized deployment-controlled KCPG REST origin policy.
- Removed mutable browser endpoint configuration from localStorage.
- Rejected REST requests whose target origin is outside the configured KCPG origin.
- Preserved workspace and correlation headers on REST requests.
- Strengthened Socket.IO event envelopes with workspace, correlation, transaction, timestamp, data and raw payload metadata when supplied by KCPG.
- Added deterministic KCPG contract certification.

## Security invariant
The browser cannot select an arbitrary REST/Socket.IO upstream through operator-editable localStorage.

## Communication boundary
React UI → KCPG → Python Organism.

The frontend never receives or forwards the Python service credential or private upstream address.

## Certification
Run `npm run test:kcpg-contract` in CI. Full release certification additionally requires real staging E2E against KCPG.
