import { create } from 'zustand';

const STORAGE_KEY = 'secureotp-theme';

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
  } catch {
    return 'light';
  }
}

function applyThemeToDocument(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#0B0D12' : '#F5F7FA');
  }
}

export const useThemeStore = create((set) => {
  const initial = getInitialTheme();
  applyThemeToDocument(initial);

  return {
    theme: initial,
    setTheme: (theme) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // Ignore storage errors in restricted environments
      }
      applyThemeToDocument(theme);
      set({ theme });
    },
    toggleTheme: () =>
      set((state) => {
        const next = state.theme === 'dark' ? 'light' : 'dark';
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // Ignore storage errors in restricted environments
        }
        applyThemeToDocument(next);
        return { theme: next };
      }),
  };
});
