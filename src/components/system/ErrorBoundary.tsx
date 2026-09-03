import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  error: Error | null;
}

/** Catches render failures so one bad page cannot kill the whole plane. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: unknown) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-[40vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-rose-500/30 bg-[#0d111b] p-6 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
            <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider">
              {this.props.fallbackTitle || 'Panel failed to render'}
            </h2>
            <p className="text-xs font-mono text-slate-400 break-words">
              {this.state.error.message}
            </p>
            <button
              type="button"
              className="mt-2 px-4 py-2 rounded-lg border border-slate-700 text-xs font-mono text-slate-200 hover:bg-slate-800 cursor-pointer"
              onClick={() => this.setState({ error: null })}
            >
              Retry panel
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
