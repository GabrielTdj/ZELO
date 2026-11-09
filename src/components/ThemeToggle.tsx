'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // Sync with localStorage on client mount (Default to 'light' if not set)
    const stored = typeof window !== 'undefined' ? (localStorage.getItem('zelo_theme') as 'light' | 'dark') : null;
    const initialTheme = stored || 'light';

    Promise.resolve().then(() => {
      setTheme(initialTheme);
      if (initialTheme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
      }
    });
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);

    if (typeof window !== 'undefined') {
      localStorage.setItem('zelo_theme', nextTheme);
    }

    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="h-9 w-9 min-h-[44px] min-w-[44px] rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-sm hover:scale-105"
      aria-label="Alternar Tema Claro/Escuro"
      aria-pressed={theme === 'dark'}
      title={theme === 'light' ? 'Mudar para Modo Escuro' : 'Mudar para Modo Claro'}
    >
      {theme === 'light' ? (
        <Moon className="w-4 h-4 text-zinc-700 hover:text-zinc-950 transition-colors" />
      ) : (
        <Sun className="w-4 h-4 text-amber-400 hover:text-amber-300 transition-colors" />
      )}
    </button>
  );
}
