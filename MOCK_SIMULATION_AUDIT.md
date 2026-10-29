# KDO Command Center — Mock / Simulated Data Audit

## Audit target
Release candidate `2.45.0`, including the Thin Modules upgrade.

## Findings

### Correct / already protected
The majority of operational pages are now backend-first. Many list/chart surfaces explicitly render `AwaitingTelemetry` or `—` when authoritative data is absent. No `Math.random()` operational telemetry generation was found in page surfaces.

### Confirmed issues found and corrected in this pass

1. **Predictions → Optimal Posting Windows**
   - Previous fallback assigned `30%` to every missing matrix cell.
   - This was synthetic telemetry and could appear as observed forecast data.
   - Corrected: missing cells now remain `—` and do not receive a score or peak state.

2. **Pulse → Stagnated Subsystems**
   - Previous fallback derived idle duration from latency (`latencyMs / 100`), inserted `42s ago`, and forced a warning status.
   - These were not authoritative observations.
   - Corrected: idle duration, heartbeat time, and status now come from backend fields when exposed; otherwise they remain unknown.

3. **Pulse → Read/Write ratio**
   - Previous UI displayed hardcoded `4.2 : 1`.
   - Corrected: ratio is calculated from backend-reported table read/write rates; if writes are unavailable/zero, the value is `—`.

4. **Data Flow Visualizer**
   - No synthetic packet records were found, but the surface used stronger live-system language such as `SYNCHRONOUS PACKET BUS • eBPF HOOKED` while the topology/event data was not populated from an event stream.
   - Corrected wording to make backend telemetry dependency explicit and prevent the visual shell from being mistaken for observed runtime telemetry.

## Static architecture views — not operational telemetry

- **AIBrain / NeuralNetworkViz** contains a fixed transformer architecture illustration. It explicitly labels itself `MODEL ARCHITECTURE` and `Architecture view — not live telemetry`, so it is retained as a static explanatory visualization rather than operational data.
- **DataFlow stage definitions** describe intended architecture and remain `unknown` for runtime fields. They are not treated as measured latency/status.
- **Failure & Recovery Lab** intentionally contains simulation scenarios. Those scenarios are governed test definitions and are explicitly labelled simulation/sandbox/staging; they must remain separated from production telemetry.

## Pages reviewed for backend-first patterns

The audit also reviewed AI Engine, AI Brain, API Analytics, Live Logs, Events, Workflow Runs, Dreams, Rule Builder, PDF Merger, GitHub Connector, Community Council, Incident Center, Integrations, Predictions, Content Quality, Competitors, Pulse, Heartbeat, Autonomous Loop, Data Flow, Guardian, Traces, Scheduler, Prometheus Metrics, Marketplace, Features, Condition Engine, Messenger, Service Detail, API Manager, Notifications, Tasks, Tenants, AI Profiles, Content Engine, Audit Logs and Dashboard surfaces.

Their primary metric/list components are backend projections or explicit unavailable states. Remaining work should focus on any future backend contract that introduces a fallback: **never substitute a plausible number, timestamp, status, success state, or chart point for missing authoritative data.**

## Important distinction

A static explanatory diagram is acceptable when clearly labelled as architecture/design. A local animation is acceptable as presentation chrome. Neither may be labelled or styled as live operational telemetry unless its values are derived from authoritative backend/WebSocket evidence.

## Validation limitation

This audit is source-level. Dependency installation, production build/typecheck, and physical-device testing remain unverified in this environment.
