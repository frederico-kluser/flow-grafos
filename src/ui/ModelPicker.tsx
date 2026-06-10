import { Bot, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { fetchModels, type ModelInfo } from '../ai/models';
import { useSettingsStore } from '../store/useSettingsStore';

export function ModelPicker() {
  const modelId = useSettingsStore((s) => s.modelId);
  const setModelId = useSettingsStore((s) => s.setModelId);
  const [open, setOpen] = useState(false);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [filter, setFilter] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void fetchModels().then(setModels);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const current = models.find((m) => m.id === modelId);
  const filtered = models.filter(
    (m) =>
      m.id.toLowerCase().includes(filter.toLowerCase()) ||
      m.name.toLowerCase().includes(filter.toLowerCase()),
  );
  // modelo atual fixado no topo
  const list = current
    ? [current, ...filtered.filter((m) => m.id !== current.id)]
    : filtered;

  return (
    <div className="relative" ref={ref}>
      <button
        className="flex items-center gap-1.5 rounded-lg bg-surface-hover px-2.5 py-1.5 text-sm text-primary hover:bg-border"
        title={`Modelo: ${modelId}`}
        onClick={() => setOpen(!open)}
      >
        <Bot size={14} className="text-accent" />
        <span className="max-w-[150px] truncate">{current?.name ?? modelId}</span>
        <ChevronDown size={14} className="text-secondary" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-80 rounded-lg border border-border bg-surface p-1.5 shadow-xl">
          <input
            autoFocus
            className="mb-1.5 w-full rounded border border-border bg-canvas px-2 py-1.5 text-sm text-primary outline-none placeholder:text-secondary focus:border-accent"
            placeholder="Filtrar modelos…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <div className="max-h-80 overflow-y-auto">
            {list.slice(0, 60).map((m) => (
              <button
                key={m.id}
                className={`flex w-full flex-col rounded px-2 py-1.5 text-left hover:bg-surface-hover ${
                  m.id === modelId ? 'bg-surface-hover' : ''
                }`}
                onClick={() => {
                  setModelId(m.id);
                  setOpen(false);
                }}
              >
                <span className={`text-sm ${m.id === modelId ? 'font-medium text-accent' : 'text-primary'}`}>
                  {m.name}
                </span>
                <span className="text-[11px] text-secondary">
                  {m.id}
                  {m.contextLength > 0 && ` · ${Math.round(m.contextLength / 1000)}k ctx`}
                  {!m.supportsStructured && ' · ⚠ sem structured output'}
                </span>
              </button>
            ))}
            {list.length === 0 && (
              <p className="px-2 py-3 text-center text-xs text-secondary">Nenhum modelo encontrado.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
