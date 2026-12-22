// Điểm vào Console (Giáo viên + Admin).
import '@gsec/ui/tokens.css';
import '@gsec/ui/buttons.css';
import '@gsec/ui/components.css';
import '@gsec/task-ui/task-ui.css';
import './app/app.css';
import './tasks/editor/editor.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
