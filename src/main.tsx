import { createRoot } from 'react-dom/client';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-ext-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-ext-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-ext-600.css';
import '@fontsource/bree-serif/latin-400.css';
import '@fontsource/bree-serif/latin-ext-400.css';
import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/patrick-hand/latin-ext-400.css';
import '@fontsource/vt323/latin-400.css';
import '@fontsource/vt323/latin-ext-400.css';
import './ui/style.css';
import './ui/telefon.css';
import { App } from './ui/App.tsx';
import { useGra } from './state/gra.ts';

createRoot(document.getElementById('root')!).render(<App />);

// Uchwyt dla testów w przeglądarce: odczyt stanu bez zgadywania z wyglądu.
Object.assign(window, { __gra: useGra });
