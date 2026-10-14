# P71 — Data Integrity / Mock Elimination Audit

This is a static audit of Command Center page source. It does not claim that every static array is fake; static arrays can be UI taxonomy, labels or schema constants. Operational data must come from an authoritative source or render as UNKNOWN/UNAVAILABLE.

Files scanned: **284**
Lexical mock/demo/synthetic hits: **15** pages
Pages with uppercase static arrays: **5**
Pages with backend-read signals: **129**

## Policy
- No fabricated operational telemetry.
- No fallback from unavailable backend state to healthy/zero/empty as if observed.
- Static UI taxonomy is allowed.
- Backend-bound operational pages must preserve UNKNOWN/DEGRADED when truth is unavailable.

## Highest-signal files
- `src/pages/DataFlowVisualizer/index.tsx` — backend signals 1; lexical mock signals 2; static arrays 1; explicit truth-safe empty handling yes
- `src/pages/Council/DecisionPipeline.tsx` — backend signals 0; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling no
- `src/pages/Dashboard/DashboardCharts.tsx` — backend signals 0; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling no
- `src/pages/LiveLogs/LogViewer.tsx` — backend signals 0; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/MetaEngine/index.tsx` — backend signals 0; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/Analytics/index.tsx` — backend signals 2; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/AIFabric/index.tsx` — backend signals 3; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/AuditLogs/index.tsx` — backend signals 3; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling no
- `src/pages/Brands/index.tsx` — backend signals 3; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AutonomousLoop/index.tsx` — backend signals 4; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/Dashboard/ObservabilityWall.tsx` — backend signals 4; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/ConditionEngine/index.tsx` — backend signals 5; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling no
- `src/pages/ConnectorFabric/index.tsx` — backend signals 5; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/BusinessActivation/index.tsx` — backend signals 6; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/Director/DirectorOperationalPanels.tsx` — backend signals 8; lexical mock signals 1; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AIBrain/NeuralNetworkViz.tsx` — backend signals 0; lexical mock signals 0; static arrays 1; explicit truth-safe empty handling no
- `src/pages/SystemSituation/index.tsx` — backend signals 1; lexical mock signals 0; static arrays 1; explicit truth-safe empty handling yes
- `src/pages/ExecutionDetail/index.tsx` — backend signals 2; lexical mock signals 0; static arrays 1; explicit truth-safe empty handling yes
- `src/pages/SocialAccounts/index.tsx` — backend signals 2; lexical mock signals 0; static arrays 1; explicit truth-safe empty handling no
- `src/pages/AIBrain/AIBrainHeader.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/AIBrain/ModelPerformance.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AIBrain/TrainingProgress.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AIBrain/index.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AIChat/index.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AIControlPlane/index.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/AIEngine/AIEngineHeader.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AIEngine/InferenceControls.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AIEngine/InferenceOutput.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AIEngine/types.ts` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/ApiAnalytics/ApiAnalyticsHeader.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/ApiAnalytics/EndpointsTable.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/ApiAnalytics/index.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/ApiAnalytics/types.ts` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AutonomousLoop/AutonomousHeader.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/AutonomousLoop/CircuitBreakersGrid.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AutonomousLoop/OODALoopVisualizer.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AutonomousLoop/PatternsLearnedList.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/AutonomousLoop/types.ts` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
- `src/pages/Circulation/BlockagesList.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling yes
- `src/pages/Circulation/CirculationHeader.tsx` — backend signals 0; lexical mock signals 0; static arrays 0; explicit truth-safe empty handling no
