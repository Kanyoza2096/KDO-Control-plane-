import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { recordFrontendMetric } from '../../lib/frontendObservability';

interface Props {
  children: ReactNode;
  fallbackLabel?: string;
}

interface State {
  hasError: boolean;
}

export class FrontendErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    recordFrontendMetric({
      kind: 'error',
      name: 'react-render-error',
      value: 1,
      unit: 'count',
      route: typeof window === 'undefined' ? undefined : window.location.pathname,
      detail: `${error.name}: ${error.message}`.slice(0, 240),
    });
    if (import.meta.env.DEV) console.error('Frontend render error', error, info);
  }

  retry = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div role="alert" className="flex min-h-64 items-center justify-center p-8">
        <div className="max-w-md rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-rose-300" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-semibold text-white">{this.props.fallbackLabel ?? 'Workspace surface unavailable'}</h2>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            The affected frontend surface failed safely. Other application domains remain isolated where possible.
          </p>
          <button
            type="button"
            onClick={this.retry}
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 px-4 font-mono text-[9px] font-bold tracking-[0.1em] text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> RETRY SURFACE
          </button>
        </div>
      </div>
    );
  }
}
