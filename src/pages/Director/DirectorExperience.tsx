import { DirectorWorkspace } from './DirectorWorkspace';
import { DirectorLivePulse } from './DirectorLivePulse';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Compass,
  Database,
  GitBranch,
  Gauge,
  Network,
  Orbit,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import './director-experience.css';

/**
 * Director v2 cognitive command experience.
 *
 * This shell communicates the intended advanced-cognition model while keeping
 * all operational state, evidence and governed workflows inside the existing
 * DirectorWorkspace. The capability map is explicitly architectural, not a
 * synthetic live-status display.
 */
export function DirectorPage() {
  return (
    <div className="director-experience dx-director">
      <header className="director-experience__masthead dx-director__masthead">
        <div className="director-experience__brand">
          <div className="director-experience__mark dx-director__mark">
            <BrainCircuit size={20} strokeWidth={1.7} />
          </div>
          <div>
            <div className="director-experience__kicker">
              KANYOZA DIGITAL ORGANISM <span>·</span> COGNITIVE OPERATIONS
            </div>
            <div className="director-experience__title">
              Persistent <span>Director</span>
            </div>
          </div>
        </div>
        <div className="director-experience__masthead-meta dx-director__meta">
          <span><ShieldCheck size={13} /> GOVERNED INTELLIGENCE</span>
          <span><Network size={13} /> EXECUTIVE CONTROL SURFACE</span>
        </div>
      </header>

      <DirectorLivePulse />

      <section className="dx-director-hero dx-director-hero--compact" aria-labelledby="dx-director-title">
        <div className="dx-director-hero__copy">
          <div className="dx-director-hero__eyebrow">
            <span className="dx-director-hero__eyebrow-mark"><Sparkles size={12} /></span>
            DIRECTOR V2 <i /> COGNITIVE OPERATIONS
          </div>
          <h1 id="dx-director-title">
            Understand the organisation.
            <span>Direct what happens next.</span>
          </h1>
          <p className="dx-director-hero__lead">
            A persistent executive control surface for organisational awareness,
            source-backed decisions and governed operations. Advanced cognition capabilities
            remain design targets until their backend contracts and runtime evidence are connected.
          </p>

          <div className="dx-director-hero__signals-block">
            <div className="dx-director-hero__signals-label">CAPABILITY DIRECTION · DESIGN TARGETS</div>
            <div className="dx-director-hero__signals" aria-label="Director cognitive capability design targets">
            <span><Compass size={12} /> WORLD MODEL</span>
            <span><Orbit size={12} /> FORECASTING</span>
            <span><Database size={12} /> DECISION MEMORY</span>
            <span><Gauge size={12} /> CONFIDENCE</span>
            <span><GitBranch size={12} /> CAUSAL REASONING</span>
            </div>
          </div>

          <div className="dx-director-hero__governance">
            <div className="dx-director-hero__governance-icon"><ShieldCheck size={17} /></div>
            <div>
              <strong>Intelligence is not execution authority.</strong>
              <span>Recommendations, strategic plans, mission admission, approval and execution remain distinct governed transitions.</span>
            </div>
            <ArrowRight className="dx-director-hero__governance-arrow" size={16} />
          </div>
        </div>

      </section>

      <div className="dx-director-workspace-label">
        <div>
          <span className="dx-director-workspace-label__eyebrow">EXECUTIVE OPERATIONS</span>
          <strong>Director workspace</strong>
        </div>
        <span className="dx-director-workspace-label__source">
          <span /> SOURCE-DRIVEN · GOVERNED
        </span>
      </div>

      <DirectorWorkspace />
      <details className="dx-cognition-disclosure">
        <summary>
          <span>
            <span className="dx-cognition-disclosure__eyebrow">COGNITIVE ARCHITECTURE</span>
            <strong>Director intelligence model</strong>
          </span>
          <span className="dx-cognition-disclosure__meta">DESIGN TARGET · REFERENCE</span>
        </summary>
        <aside className="dx-cognition-map" aria-label="Director advanced cognition architecture map">
          <div className="dx-cognition-map__header">
            <div>
              <span className="dx-cognition-map__overline">COGNITIVE ARCHITECTURE</span>
              <strong>Director intelligence model</strong>
            </div>
            <span className="dx-cognition-map__status">DESIGN TARGET</span>
          </div>

          <div className="dx-cognition-map__core">
            <div className="dx-cognition-map__core-orbit dx-cognition-map__core-orbit--outer" />
            <div className="dx-cognition-map__core-orbit dx-cognition-map__core-orbit--inner" />
            <div className="dx-cognition-map__core-icon"><BrainCircuit size={21} /></div>
            <div className="dx-cognition-map__core-copy">
              <strong>DIRECTOR</strong>
              <span>Persistent cognitive core</span>
            </div>
            <span className="dx-cognition-map__core-index">KDO / 02</span>
          </div>

          <div className="dx-cognition-map__nodes">
            <div className="dx-cognition-node">
              <span className="dx-cognition-node__icon"><Compass size={14} /></span>
              <span><strong>World model</strong><small>Organisational state</small></span>
            </div>
            <div className="dx-cognition-node">
              <span className="dx-cognition-node__icon"><Orbit size={14} /></span>
              <span><strong>Forecasting</strong><small>Trajectories & scenarios</small></span>
            </div>
            <div className="dx-cognition-node">
              <span className="dx-cognition-node__icon"><Database size={14} /></span>
              <span><strong>Decision memory</strong><small>Outcome-linked recall</small></span>
            </div>
            <div className="dx-cognition-node">
              <span className="dx-cognition-node__icon"><Gauge size={14} /></span>
              <span><strong>Confidence calibration</strong><small>Confidence & uncertainty</small></span>
            </div>
            <div className="dx-cognition-node">
              <span className="dx-cognition-node__icon"><GitBranch size={14} /></span>
              <span><strong>Causal attribution</strong><small>Cause, effect & impact</small></span>
            </div>
            <div className="dx-cognition-node">
              <span className="dx-cognition-node__icon"><Workflow size={14} /></span>
              <span><strong>Adaptive planning</strong><small>Dependency-aware priorities</small></span>
            </div>
          </div>
          <div className="dx-cognition-node dx-cognition-node--wide">
            <span className="dx-cognition-node__icon"><Sparkles size={14} /></span>
            <span><strong>Meta-cognition</strong><small>Reasoning review & self-correction</small></span>
          </div>

          <div className="dx-cognition-map__ooda">
            <div className="dx-cognition-map__ooda-label">CONTINUOUS ADAPTIVE LOOP</div>
            <div className="dx-cognition-map__ooda-steps">
              <span>OBSERVE</span><i />
              <span>ORIENT</span><i />
              <span>DECIDE</span><i />
              <span>ACT</span><i />
              <span>LEARN</span>
            </div>
          </div>

          <div className="dx-cognition-map__note">
            <Activity size={12} />
            <span>Architecture reference · operational readiness is shown by source-backed workspace evidence below.</span>
          </div>
        </aside>
      </details>
    </div>
  );
}

export default DirectorPage;
