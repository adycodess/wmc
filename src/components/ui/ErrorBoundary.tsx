import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-ivory flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-ivory-surface border border-hairline rounded-lg p-8 text-center">
            <h2 className="font-serif text-2xl text-violet mb-3">
              Something went out of tune
            </h2>
            <p className="text-sm text-ink-muted mb-6 leading-relaxed">
              We hit an unexpected issue while loading this section. Please reload the page to try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep transition-colors cursor-pointer"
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
