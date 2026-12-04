import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  getStoredTheme,
  setThemeMode,
  subscribeThemeChange,
  type ThemeMode,
} from '../lib/theme';

interface ThemeToggleButtonProps {
  className?: string;
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({ className = '' }) => {
  const [mode, setMode] = useState<ThemeMode>(() => getStoredTheme());

  useEffect(() => {
    return subscribeThemeChange(setMode);
  }, []);

  const isDark = mode === 'dark';

  const handleToggle = () => {
    const next: ThemeMode = isDark ? 'light' : 'dark';
    setMode(next);
    setThemeMode(next);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
      className={`theme-preserve w-10 h-10 rounded-xl border inline-flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer shrink-0 ${
        isDark
          ? 'bg-[#0B1220] hover:bg-[#172033] border-[#263248] text-[#E2E8F0] shadow-xs'
          : 'bg-white hover:bg-[#F9FAFB] border-[#E5E7EB] text-[#0F172A] shadow-2xs'
      } ${className}`}
    >
      {isDark ? (
        <Sun className="w-[18px] h-[18px] stroke-[2.1] text-[#E2E8F0] transition-transform duration-200 hover:rotate-12" />
      ) : (
        <Moon className="w-[18px] h-[18px] stroke-[2.1] text-[#0F172A] transition-transform duration-200 hover:-rotate-12" />
      )}
    </button>
  );
};
