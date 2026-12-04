import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { initTheme } from './lib/theme';

initTheme();

// Register lightweight PWA Service Worker (sw.js) for instant cached repeat visits & offline support
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
