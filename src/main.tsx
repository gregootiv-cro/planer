import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './ekrani/App';
import { indexedDbSpremiste } from './spremiste';
import './stil.css';

// Nova verzija se sama učita (podaci ostaju u IndexedDB-u).
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App spremiste={indexedDbSpremiste()} />
  </StrictMode>,
);
