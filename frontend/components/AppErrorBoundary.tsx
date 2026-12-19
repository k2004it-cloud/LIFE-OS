import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State { hasError: boolean }

export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    console.error('LifeOS interface error:', { name: error.name });
  }

  render() {
    if (this.state.hasError) {
      return <main className="app-error-screen" role="alert"><h1>LifeOS needs to reload</h1><p>If an offline workspace copy was saved earlier, it remains on this device. Reload the page to try again.</p><button type="button" onClick={() => window.location.reload()}>Reload LifeOS</button></main>;
    }
    return this.props.children;
  }
}
