import { DirectorWorkspace } from './DirectorWorkspace';
import { ArrowUpRight, Command, ShieldCheck, Sparkles } from 'lucide-react';
import './director-experience.css';

/**
 * Director v2 elite operator experience.
 * The established workspace remains the source of truth for feeds, governance,
 * collaboration and mission runtime; this composition gives it a coherent
 * executive shell without duplicating or bypassing its workflows.
 */
export function DirectorPage() {
  return (
    <div className="director-experience">
      <div className="director-experience__masthead">
        <div className="director-experience__brand">
          <div className="director-experience__mark"><Command size={19} strokeWidth={1.8}/></div>
          <div>
            <div className="director-experience__kicker">KANYOZA DIGITAL ORGANISM <span>·</span> EXECUTIVE SYSTEM</div>
            <div className="director-experience__title">Director <span>Command</span></div>
          </div>
        </div>
        <div className="director-experience__masthead-meta">
          <span><ShieldCheck size={13}/> GOVERNED INTELLIGENCE</span>
          <span className="director-experience__live"><i/> WORKSPACE CONSOLE</span>
        </div>
      </div>
      <div className="director-experience__intro">
        <div>
          <div className="director-experience__eyebrow"><Sparkles size={13}/> DIRECTOR V2 · EXECUTIVE OPERATIONS</div>
          <h1>See the whole picture.<br/><em>Move with evidence.</em></h1>
          <p>One command environment for intelligence, collaboration, strategic decisions and governed mission operations.</p>
        </div>
        <div className="director-experience__principle">
          <span>OPERATING PRINCIPLE</span>
          <strong>Evidence before authority.</strong>
          <small>Recommendations remain advisory. Strategy, admission, approval and execution are distinct governed transitions.</small>
          <ArrowUpRight size={17}/>
        </div>
      </div>
      <DirectorWorkspace />
    </div>
  );
}

export default DirectorPage;
