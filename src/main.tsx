import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './ekrani/App';
import { indexedDbSpremiste } from './spremiste';
// Outfit (za „otiv“ i velike brojke) je u paketu aplikacije, da radi i bez interneta.
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import './stil.css';

// Nova verzija se sama učita (podaci ostaju u IndexedDB-u).
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App spremiste={indexedDbSpremiste()} />
  </StrictMode>,
);
