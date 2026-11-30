import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 transition-colors hover:bg-ink/5 dark:border-paper/20 dark:hover:bg-paper/10"
    >
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
