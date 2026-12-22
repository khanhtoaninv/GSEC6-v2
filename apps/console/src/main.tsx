// Điểm vào Console (Giáo viên + Admin).
import '@gsec/ui/tokens.css';
import '@gsec/ui/buttons.css';
import '@gsec/ui/components.css';
import '@gsec/task-ui/task-ui.css';
import './app/app.css';
import './tasks/editor/editor.css';
import { ErrorBoundary } from '@gsec/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { Crash } from './app/Crash';

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <ErrorBoundary fallback={<Crash />}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
