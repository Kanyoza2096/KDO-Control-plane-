import { DirectorWorkspace } from './DirectorWorkspace';
import { DirectorLivePulse } from './DirectorLivePulse';
import {
  ArrowUpRight,
  BrainCircuit,
  Compass,
  Database,
  GitBranch,
  Gauge,
  Network,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import './director-experience.css';
import './director-command.css';

/**
 * Director v2 executive command experience.
 *
 * This page shell is intentionally presentation-only: the live pulse and all
 * operational workspaces continue to use their existing source-backed hooks,
 * API contracts and governed command paths.
 */
export function DirectorPage() {
  return (
    <main className="director-experience dc-director-command" aria-labelledby="dc-director-title">
      <header className="dc-masthead">
        <div className="dc-masthead__brand">
          <div className="dc-masthead__mark" aria-hidden="true">
            <BrainCircuit size={21} strokeWidth={1.65} />
          </div>
          <div className="min-w-0">
            <div className="dc-masthead__eyebrow">
              KANYOZA DIGITAL ORGANISM <span>·</span> EXECUTIVE INTELLIGENCE
            </div>
            <div className="dc-masthead__title">
              The <span>Director</span>
            </div>
            <div className="dc-masthead__subtitle">
              Strategic coordination · evidence-led decisions · governed operations
            </div>
          </div>
        </div>

        <div className="dc-masthead__meta" aria-label="Director operating principles">
          <span><ShieldCheck size={12} /> GOVERNED BY DESIGN</span>
          <span><Network size={12} /> ORGANISATION-WIDE CONTEXT</span>
        </div>
      </header>

      <div className="dc-pulse-wrap">
        <DirectorLivePulse />
      </div>

      <section className="dc-hero" aria-labelledby="dc-director-title">
        <div className="dc-hero__main">
          <div className="dc-overline">THE ORGANISATION'S EXECUTIVE INTELLIGENCE</div>
          <h2 id="dc-director-title">
            See the whole picture.
            <span>Direct the next move.</span>
          </h2>
          <p className="dc-hero__description">
            The Director provides source-backed decisions and governed operations:
            organisational objectives are translated into coordinated intelligence,
            evidence-backed recommendations and governed mission proposals. Advanced
            cognition capabilities remain design targets until their backend contracts
            and runtime evidence are connected.
          </p>

          <div className="dc-hero__actions">
            <a className="dc-hero__action" href="#director-workspace">
              Open mission workspace <ArrowUpRight aria-hidden="true" />
            </a>
            <a className="dc-hero__action dc-hero__action--quiet" href="#director-cognition-model">
              Explore the operating model <Compass aria-hidden="true" />
            </a>
          </div>

          <div className="dc-hero__guardrail">
            <ShieldCheck aria-hidden="true" />
            <span>
              <strong>Intelligence is not execution authority.</strong> Collaboration and
              recommendations remain advisory; mission admission, approval and execution
              are separate governed transitions.
            </span>
          </div>
        </div>

        <aside className="dc-model" aria-label="Director cognitive operating model">
          <div className="dc-model__head">
            <div>
              <div className="dc-model__eyebrow">HOW THE DIRECTOR THINKS</div>
              <h3>One coordinating intelligence</h3>
            </div>
            <span className="dc-model__reference">ARCHITECTURE REFERENCE</span>
          </div>

          <div className="dc-model__core" aria-label="Director cognitive core">
            <div className="dc-model__core-icon"><BrainCircuit aria-hidden="true" /></div>
            <span className="dc-model__core-label">DIRECTOR</span>
          </div>

          <div className="dc-model__nodes">
            <div className="dc-model__node">
              <span className="dc-model__node-icon"><Compass aria-hidden="true" /></span>
              <span><strong>Context</strong><small>Understand organisational state</small></span>
            </div>
            <div className="dc-model__node">
              <span className="dc-model__node-icon"><Database aria-hidden="true" /></span>
              <span><strong>Evidence</strong><small>Trace sources and freshness</small></span>
            </div>
            <div className="dc-model__node">
              <span className="dc-model__node-icon"><GitBranch aria-hidden="true" /></span>
              <span><strong>Judgement</strong><small>Compare options and dissent</small></span>
            </div>
            <div className="dc-model__node">
              <span className="dc-model__node-icon"><ShieldCheck aria-hidden="true" /></span>
              <span><strong>Governance</strong><small>Respect policy and authority</small></span>
            </div>
          </div>

          <div className="dc-model__loop" aria-label="Conceptual adaptive operating loop">
            <span>OBSERVE</span><i />
            <span>ORIENT</span><i />
            <span>DECIDE</span><i />
            <span>COORDINATE</span><i />
            <span>LEARN</span>
          </div>
          <p className="dc-model__footnote">
            Conceptual operating model · not a live activity or readiness indicator
          </p>
        </aside>
      </section>

      <section id="director-workspace" className="dc-workspace-section" aria-labelledby="dc-workspace-title">
        <div className="dc-section-heading">
          <div>
            <div className="dc-section-heading__eyebrow">STRATEGIC OPERATING SURFACE</div>
            <h2 id="dc-workspace-title">Mission workspace</h2>
            <p>
              Inspect organisational posture, coordinate specialist collaboration,
              examine evidence, shape strategic plans and follow governed mission progress.
            </p>
          </div>
          <div className="dc-section-heading__source">
            SOURCE-DRIVEN<br />GOVERNED WORKFLOWS
          </div>
        </div>

        <div className="dc-workspace-frame">
          <DirectorWorkspace />
        </div>
      </section>

      <details id="director-cognition-model" className="dc-architecture">
        <summary>
          <span>
            <span className="dc-architecture__eyebrow">REFERENCE ARCHITECTURE</span>
            <span className="dc-architecture__title">Director cognition and decision model</span>
          </span>
          <span className="dc-architecture__meta">DESIGN TARGET · CONCEPTUAL · NOT LIVE TELEMETRY</span>
        </summary>
        <div className="dc-architecture__body">
          <p>
            The intended Director combines organisational context, evidence evaluation,
            causal reasoning and adaptive planning. These are architectural responsibilities;
            only capabilities exposed by current backend contracts should be presented as operational.
          </p>
          <div className="dc-architecture__eyebrow">CAPABILITY DIRECTION · DESIGN TARGETS</div>
          <div className="dc-architecture__pillars">
            <div className="dc-architecture__pillar"><Compass /> World model</div>
            <div className="dc-architecture__pillar"><Database /> Decision memory</div>
            <div className="dc-architecture__pillar"><Gauge /> Confidence calibration</div>
            <div className="dc-architecture__pillar"><GitBranch /> Causal attribution</div>
            <div className="dc-architecture__pillar"><Workflow /> Adaptive planning</div>
            <div className="dc-architecture__pillar"><BrainCircuit /> Meta-cognition</div>
          </div>
        </div>
      </details>
    </main>
  );
}

export default DirectorPage;
