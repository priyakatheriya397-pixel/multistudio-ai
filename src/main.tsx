import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {StudioErrorBoundary} from './components/studio/StudioErrorBoundary.tsx';
import {initPwaListeners, registerStudioServiceWorker} from './studio/pwaHelper.ts';
import './index.css';

initPwaListeners();
registerStudioServiceWorker();

createRoot(document.getElementById('root')!).render(
  <StudioErrorBoundary>
    <App />
  </StudioErrorBoundary>
);
