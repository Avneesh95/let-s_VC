import { Component } from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";
import Logo from "./Logo";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error("Uncaught error:", error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-paper text-ink px-4">
          <div className="text-center flex flex-col items-center gap-4 max-w-sm bg-surface border border-line rounded-2xl p-8 shadow-md">
            <Logo size="md" />
            <span className="w-12 h-12 rounded-2xl bg-danger/10 text-danger flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </span>
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-ink">Something went wrong</h1>
              <p className="text-inkmuted text-sm leading-relaxed">
                Try reloading the page. If this keeps happening, check your camera or microphone permissions.
              </p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="min-h-[44px] bg-brand hover:bg-brand-dark transition-colors text-white font-semibold rounded-xl px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
