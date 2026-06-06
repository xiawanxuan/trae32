import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initOfflineSystem } from '@/utils/offline';

(async () => {
  await initOfflineSystem();
  
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
})();
