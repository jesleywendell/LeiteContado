import { Component, type ReactNode } from 'react';
import { logError } from '../../data/error-log';
import { Button } from './button';

type ErrorBoundaryProps = { children: ReactNode };
type ErrorBoundaryState = { hasFailed: boolean };

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasFailed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasFailed: true };
  }

  override componentDidCatch(error: unknown): void {
    void logError(error);
  }

  override render(): ReactNode {
    if (!this.state.hasFailed) return this.props.children;

    return (
      <main role="alert" className="mx-auto flex max-w-xl flex-col gap-4 p-6 text-center">
        <h1 className="text-2xl font-extrabold">Alguma coisa deu errado</h1>
        <p>O que já foi anotado continua guardado.</p>
        <Button
          onClick={() => {
            window.location.hash = '';
            window.location.reload();
          }}
        >
          Abrir de novo
        </Button>
      </main>
    );
  }
}
