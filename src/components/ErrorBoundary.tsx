import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let readableMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
        };
        if (parsed?.error) {
          readableMessage = `${parsed.error}${
            parsed.operationType ? ` (${parsed.operationType})` : ''
          }`;
        }
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-stone-200 p-8">
            <p className="text-xs uppercase tracking-widest text-stone-500 mb-2">
              Athenaeum Notice
            </p>
            <h1 className="font-serif text-3xl font-semibold text-stone-900 mb-3">
              Reading Room Interrupted
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed mb-6">
              {readableMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors whitespace-nowrap"
            >
              Reload Library
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
