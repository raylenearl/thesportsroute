import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error boundary caught:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#edeef0] text-[#151617] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#dcdee0] rounded-lg p-6 text-center space-y-3 shadow-sm">
            <h1 className="text-xl font-bold text-[#151617]">Something went wrong</h1>
            <p className="text-sm text-[#595c60]">
              We hit an unexpected issue loading The Sports Route. Please reload the page to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-md bg-[#cc0000] hover:bg-[#b00000] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
