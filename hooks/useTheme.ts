import { useState, useEffect } from 'react';

/**
 * Custom hook to manage light/dark theme.
 * Persists preference to localStorage and updates the DOM.
 * Defaults to Dark Mode.
 */
export const useTheme = () => {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Check local storage or system preference on mount
    const stored = localStorage.getItem('theme');
    
    // Default to dark if no storage found, or if explicitly set to dark
    if (!stored || stored === 'dark') {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDark(false);
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  return { isDark, toggleTheme };
};