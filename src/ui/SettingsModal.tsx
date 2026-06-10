import { Globe, KeyRound, Loader2, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { OpenRouterError, testConnection } from '../ai/openrouter';
import type { SearchMode } from '../core/constants';
import { wipeAllData } from '../db/repo';
import { useChatStore } from '../store/useChatStore';
import { useSettingsStore } from '../store/useSettingsStore';

const SEARCH_OPTIONS: { id: SearchMode; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'A IA decide quando pesquisar na web (recomendado)' },
  { id: 'force', label: 'Sempre', hint: 'Pesquisa na web em todo turno (mais caro)' },
  { id: 'off', label: 'Off', hint: 'Nunca pesquisa (sem fontes novas)' },
];

export function SettingsModal() {
  const settingsOpen = useSettingsStore((s) => s.settingsOpen);
  const closeSettings = useSettingsStore((s) => s.closeSettings);
  const apiKey = useSettingsStore((s) => s.apiKey);
  const setApiKey = useSettingsStore((s) => s.setApiKey);
  const modelId = useSettingsStore((s) => s.modelId);
  const searchMode = useSettingsStore((s) => s.searchMode);
  const setSearchMode = useSettingsStore((s) => s.setSearchMode);
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

  const [keyDraft, setKeyDraft] = useState(apiKey);
  const [testState, setTestState] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const [testMessage, setTestMessage] = useState('');

  if (!settingsOpen) return null;

  const saveKey = () => setApiKey(keyDraft.trim());

  const runTest = async () => {
    saveKey();
    setTestState('testing');
    try {
      await testConnection(keyDraft.trim(), modelId);
      setTestState('ok');
      setTestMessage('Conexão OK!');
    } catch (err) {
      setTestState('fail');
      setTestMessage(err instanceof OpenRouterError ? err.message : 'Falha no teste.');
    }
  };

  const handleWipe = async () => {
    if (!confirm('Apagar TODOS os mapas, conversas e histórico? Essa ação não tem volta.')) return;
    await wipeAllData();
    useChatStore.getState().reset();
    location.reload();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-primary">Configurações</h2>
          <button className="rounded p-1 text-secondary hover:text-primary" onClick={closeSettings}>
            <X size={16} />
          </button>
        </div>

        <label className="mb-1 flex items-center gap-1.5 text-sm font-medium text-primary">
          <KeyRound size={14} className="text-accent" /> Chave da OpenRouter
        </label>
        <input
          type="password"
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-primary outline-none placeholder:text-secondary focus:border-accent"
          placeholder="sk-or-v1-…"
          value={keyDraft}
          onChange={(e) => setKeyDraft(e.target.value)}
          onBlur={saveKey}
        />
        <p className="mt-1 text-[11px] text-secondary">
          Armazenada apenas no seu navegador. Crie uma chave (com limite de gasto) em{' '}
          <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="text-accent hover:underline">
            openrouter.ai/keys
          </a>
          .
        </p>

        <div className="mt-2 flex items-center gap-2">
          <button
            className="flex items-center gap-1.5 rounded bg-surface-hover px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-border disabled:opacity-50"
            disabled={!keyDraft.trim() || testState === 'testing'}
            onClick={() => void runTest()}
          >
            {testState === 'testing' && <Loader2 size={12} className="animate-spin" />}
            Testar conexão
          </button>
          {testState === 'ok' && <span className="text-xs text-status-mastered">{testMessage}</span>}
          {testState === 'fail' && <span className="text-xs text-red-400">{testMessage}</span>}
        </div>

        <div className="mt-4">
          <label className="mb-1 flex items-center gap-1.5 text-sm font-medium text-primary">
            <Globe size={14} className="text-accent" /> Pesquisa na web
          </label>
          <div className="flex gap-1">
            {SEARCH_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                title={opt.hint}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium ${
                  searchMode === opt.id
                    ? 'bg-accent text-white'
                    : 'bg-surface-hover text-secondary hover:text-primary'
                }`}
                onClick={() => setSearchMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-secondary">
            {SEARCH_OPTIONS.find((o) => o.id === searchMode)?.hint}
          </p>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-sm font-medium text-primary">Tema</label>
          <div className="flex gap-1">
            <button
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium ${
                theme === 'light' ? 'bg-accent text-white' : 'bg-surface-hover text-secondary hover:text-primary'
              }`}
              onClick={() => setTheme('light')}
            >
              <Sun size={13} /> Claro
            </button>
            <button
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium ${
                theme === 'dark' ? 'bg-accent text-white' : 'bg-surface-hover text-secondary hover:text-primary'
              }`}
              onClick={() => setTheme('dark')}
            >
              <Moon size={13} /> Escuro
            </button>
          </div>
        </div>

        <div className="mt-5 border-t border-border pt-3">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-red-400">
            Zona de perigo
          </p>
          <button
            className="rounded border border-red-400/50 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-400/10"
            onClick={() => void handleWipe()}
          >
            Apagar todos os dados
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] text-secondary">
          Modelo atual: {modelId} — troque na barra superior.
        </p>
      </div>
    </div>
  );
}
