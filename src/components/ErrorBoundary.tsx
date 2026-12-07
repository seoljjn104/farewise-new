import React from "react";

/**
 * Error boundary that catches render errors in its subtree and shows a retry UI
 * instead of blanking the entire application.
 */
export class ErrorBoundary extends React.Component<
  { children?: React.ReactNode; fallback?: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children?: React.ReactNode; fallback?: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error };
  }

  render() {
    if (this.state.error) {
      const content = this.props.fallback ?? (
        <div className="error-boundary" role="alert" aria-live="assertive">
          <div className="error-boundary-body">
            <div className="error-boundary-icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
            </div>
            <h3>Something went wrong</h3>
            <p>{this.state.error.message}</p>
            <button type="button" className="primary-btn" onClick={() => this.setState({ error: null })} style={{ marginTop: 12 }}>
              Try again
            </button>
          </div>
        </div>
      );
      return <div className="error-boundary-wrap">{content}</div>;
    }
    return this.props.children ?? null;
  }
}
