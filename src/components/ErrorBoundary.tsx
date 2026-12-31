import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fdf6e7] text-[#1d243b] flex items-center justify-center p-6">
          <div className="max-w-md w-full comic-card p-8 text-center">
            <h1 className="font-display text-2xl font-bold mb-3">Oops, something broke</h1>
            <p className="text-sm text-[#1d243b]/75 mb-6">
              Reload the page to jump back in.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-bold bg-[#f5b83d] text-[#1d243b] comic-btn cursor-pointer"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
