import { create } from 'zustand';
import { DEFAULT_MODEL, LS_KEYS, type SearchMode } from '../core/constants';

type Theme = 'light' | 'dark';

interface SettingsState {
  apiKey: string;
  modelId: string;
  searchMode: SearchMode;
  theme: Theme;
  settingsOpen: boolean;
  setApiKey: (key: string) => void;
  setModelId: (id: string) => void;
  setSearchMode: (mode: SearchMode) => void;
  setTheme: (theme: Theme) => void;
  openSettings: () => void;
  closeSettings: () => void;
}

function read(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // localStorage indisponível (modo privado etc.) — segue só em memória
  }
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

const initialTheme = (read(LS_KEYS.theme, 'dark') as Theme) || 'dark';
if (typeof document !== 'undefined') applyTheme(initialTheme);

export const useSettingsStore = create<SettingsState>((set) => ({
  apiKey: read(LS_KEYS.apiKey, ''),
  modelId: read(LS_KEYS.model, DEFAULT_MODEL),
  searchMode: (read(LS_KEYS.searchMode, 'auto') as SearchMode) || 'auto',
  theme: initialTheme,
  // primeira execução sem chave abre as configurações
  settingsOpen: read(LS_KEYS.apiKey, '') === '',
  setApiKey: (apiKey) => {
    write(LS_KEYS.apiKey, apiKey);
    set({ apiKey });
  },
  setModelId: (modelId) => {
    write(LS_KEYS.model, modelId);
    set({ modelId });
  },
  setSearchMode: (searchMode) => {
    write(LS_KEYS.searchMode, searchMode);
    set({ searchMode });
  },
  setTheme: (theme) => {
    write(LS_KEYS.theme, theme);
    applyTheme(theme);
    set({ theme });
  },
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
}));
