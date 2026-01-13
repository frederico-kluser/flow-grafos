import { useState, useEffect } from 'react';

export type ThemeName = 'flowgraph' | 'light' | 'dracula' | 'monokai' | 'nord' | 'solarized' | 'gruvbox' | 'cyberpunk';

export const useTheme = () => {
  const [currentTheme, setCurrentTheme] = useState<ThemeName>('flowgraph');

  useEffect(() => {
    // Check local storage
    const stored = localStorage.getItem('app_theme') as ThemeName;
    const initial = stored || 'flowgraph';
    setCurrentTheme(initial);
    document.documentElement.setAttribute('data-theme', initial);
    
    // Legacy support: remove 'dark' class if present, rely on data-attribute
    document.documentElement.classList.remove('dark');
    if (initial !== 'light') {
        // We can keep 'dark' class for some Tailwind legacy utilities if needed, 
        // but our new CSS vars handle the colors.
        document.documentElement.classList.add('dark'); 
    }
  }, []);

  const changeTheme = (theme: ThemeName) => {
    setCurrentTheme(theme);
    localStorage.setItem('app_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    
    // Sync with Tailwind 'dark' class for legacy utilities/libraries that expect it
    if (theme === 'light') {
        document.documentElement.classList.remove('dark');
    } else {
        document.documentElement.classList.add('dark');
    }
  };

  return { currentTheme, changeTheme };
};