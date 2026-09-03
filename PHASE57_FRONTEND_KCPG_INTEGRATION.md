# Phase 57 — Frontend → KCPG Control Plane Integration

## Scope
Frontend only. The Python organism is not addressed directly.

## Architecture
React Control Plane → KCPG → Python Autonomous Core

Realtime terminates at KCPG Socket.IO `/dashboard`. The frontend uses the KCPG contract and never knows the Python service credential or private upstream address.

## Implemented
- Replaced the custom native-WebSocket protocol with `socket.io-client`.
- Uses the KCPG `/dashboard` namespace and `/socket.io` path.
- Uses the current Supabase access token only in the Socket.IO handshake; it is not written by this integration to localStorage, query parameters, or application state.
- Added typed KCPG event normalization.
- Preserved bounded UI state and Truth Engine semantics.
- Command-result events update the existing command lifecycle state without treating acknowledgement as verification.
- Added a contract smoke test.
- Supports `VITE_KCPG_ORIGIN`; defaults to the browser origin for same-origin deployments.

## Security boundary
The browser communicates with KCPG only. The Python service token remains a server-side KCPG secret.

## Workspace boundary
KCPG remains authoritative for workspace authorization and Socket.IO room membership. The frontend does not attempt to join arbitrary workspace rooms or reproduce authorization logic.

## Production requirements
- KCPG must be deployed as the browser's control-plane origin or explicitly configured in `VITE_KCPG_ORIGIN`.
- KCPG CORS/session configuration must allow the approved frontend origin when cross-origin.
- Supabase access-token verification must match the KCPG authentication contract.
- Browser E2E must verify `/dashboard` handshake, workspace isolation, command correlation, and reconnect behavior.
