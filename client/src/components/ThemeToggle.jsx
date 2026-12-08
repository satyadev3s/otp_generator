import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '../stores/useThemeStore';

export function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileTap={{ scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      className="inline-flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-text transition-colors hover:border-accent-text/40 hover:bg-surface-elevated"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-accent-text" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-violet-text" aria-hidden="true" />
      )}
      <span className="hidden font-mono text-xs uppercase tracking-wider lg:inline">
        {isDark ? 'Dark' : 'Light'}
      </span>
    </motion.button>
  );
}
