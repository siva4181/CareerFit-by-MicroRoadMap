export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'careerfit_theme_mode';
const THEME_EVENT_NAME = 'careerfit-theme-change';

export function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // ignore storage access issues
  }
  return 'light';
}

export function applyThemeToDom(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const isDark = mode === 'dark';
  const root = document.documentElement;

  root.classList.toggle('dark', isDark);
  root.setAttribute('data-theme', mode);

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', isDark ? '#090E1A' : '#5B46F6');
  }
}

export function initTheme(): ThemeMode {
  const mode = getStoredTheme();
  applyThemeToDom(mode);
  return mode;
}

export function setThemeMode(mode: ThemeMode): void {
  applyThemeToDom(mode);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT_NAME, { detail: mode }));
  }
}

export function subscribeThemeChange(listener: (mode: ThemeMode) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustom = (ev: Event) => {
    const detail = (ev as CustomEvent<ThemeMode>).detail;
    if (detail === 'dark' || detail === 'light') {
      listener(detail);
    }
  };

  const handleStorage = (ev: StorageEvent) => {
    if (ev.key === THEME_STORAGE_KEY && (ev.newValue === 'dark' || ev.newValue === 'light')) {
      applyThemeToDom(ev.newValue);
      listener(ev.newValue);
    }
  };

  window.addEventListener(THEME_EVENT_NAME, handleCustom);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(THEME_EVENT_NAME, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}
