import { ThemeName } from '../../../hooks/useTheme';

export interface ThemeDefinition {
  id: ThemeName;
  name: string;
  colors: string[]; // [Background, Accent, Secondary/Border]
}

export const THEMES: ThemeDefinition[] = [
  { id: 'flowgraph', name: 'Flow Default', colors: ['#0f172a', '#6366f1', '#94a3b8'] },
  { id: 'dracula', name: 'Dracula', colors: ['#282a36', '#ff79c6', '#bd93f9'] },
  { id: 'monokai', name: 'Monokai', colors: ['#272822', '#a6e22e', '#f92672'] },
  { id: 'nord', name: 'Nord', colors: ['#2e3440', '#88c0d0', '#d8dee9'] },
  { id: 'solarized', name: 'Solarized', colors: ['#002b36', '#b58900', '#839496'] },
  { id: 'gruvbox', name: 'Gruvbox', colors: ['#282828', '#fe8019', '#ebdbb2'] },
  { id: 'cyberpunk', name: 'Cyberpunk', colors: ['#000000', '#ff0055', '#ffee00'] },
  { id: 'light', name: 'Light', colors: ['#f8fafc', '#3b82f6', '#0f172a'] },
];

export const getThemeColor = (themeId: ThemeName): string => {
  const theme = THEMES.find(t => t.id === themeId);
  return theme ? theme.colors[0] : '#0f172a';
};
