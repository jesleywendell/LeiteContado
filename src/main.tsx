import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { logError, logUnhandledErrors } from './data/error-log';
import { seedIfEmpty } from './data/seed';
import { App } from './ui/app';
import { ErrorBoundary } from './ui/components/error-boundary';
import './ui/styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element in index.html');

logUnhandledErrors();
seedIfEmpty().catch(logError);

createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
