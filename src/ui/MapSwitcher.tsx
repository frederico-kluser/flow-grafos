import { ChevronDown, Download, Map as MapIcon, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { exportMapBundle, importMapBundle } from '../db/repo';
import { useChatStore } from '../store/useChatStore';
import { useMapStore } from '../store/useMapStore';

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function MapSwitcher() {
  const mapId = useMapStore((s) => s.mapId);
  const mapName = useMapStore((s) => s.mapName);
  const mapsIndex = useMapStore((s) => s.mapsIndex);
  const createMap = useMapStore((s) => s.createMap);
  const switchMap = useMapStore((s) => s.switchMap);
  const renameMap = useMapStore((s) => s.renameMap);
  const deleteMap = useMapStore((s) => s.deleteMap);
  const refreshIndex = useMapStore((s) => s.refreshIndex);
  const loadForMap = useChatStore((s) => s.loadForMap);

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleCreate = async () => {
    const topic = prompt('Sobre o que você quer aprender?');
    if (!topic?.trim()) return;
    const id = await createMap(topic.trim(), topic.trim());
    await loadForMap(id);
    setOpen(false);
  };

  const handleSwitch = async (id: string) => {
    await switchMap(id);
    await loadForMap(id);
    setOpen(false);
  };

  const handleRename = async (id: string, current: string) => {
    const name = prompt('Novo nome do mapa:', current);
    if (name?.trim()) await renameMap(id, name.trim());
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apagar o mapa "${name}" e todo o seu histórico? Essa ação não tem volta.`)) return;
    await deleteMap(id);
    const next = useMapStore.getState().mapId;
    if (next) await loadForMap(next);
    else useChatStore.getState().reset();
  };

  const handleExport = async (id: string, name: string) => {
    const bundle = await exportMapBundle(id);
    if (bundle) downloadJson(`${name.toLowerCase().replace(/\s+/g, '-')}.mapa-vivo.json`, bundle);
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const project = await importMapBundle(JSON.parse(text));
      await refreshIndex();
      await handleSwitch(project.id);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Falha ao importar o arquivo.');
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        className="flex items-center gap-1.5 rounded-lg bg-surface-hover px-2.5 py-1.5 text-sm text-primary hover:bg-border"
        onClick={() => setOpen(!open)}
      >
        <MapIcon size={14} className="text-accent" />
        <span className="max-w-[180px] truncate">{mapName || 'Sem mapa'}</span>
        <ChevronDown size={14} className="text-secondary" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-72 rounded-lg border border-border bg-surface p-1.5 shadow-xl">
          <button
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-accent hover:bg-surface-hover"
            onClick={() => void handleCreate()}
          >
            <Plus size={14} /> Novo mapa…
          </button>
          <button
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-secondary hover:bg-surface-hover hover:text-primary"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={14} /> Importar JSON…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportFile(file);
              e.target.value = '';
            }}
          />

          {mapsIndex.length > 0 && <div className="my-1 border-t border-border" />}

          <div className="max-h-72 overflow-y-auto">
            {mapsIndex.map((m) => (
              <div
                key={m.id}
                className={`group flex items-center gap-1 rounded px-2 py-1.5 text-sm hover:bg-surface-hover ${
                  m.id === mapId ? 'bg-surface-hover' : ''
                }`}
              >
                <button
                  className="flex min-w-0 flex-1 flex-col text-left"
                  onClick={() => void handleSwitch(m.id)}
                >
                  <span className={`truncate ${m.id === mapId ? 'font-medium text-accent' : 'text-primary'}`}>
                    {m.name}
                  </span>
                  <span className="text-[11px] text-secondary">
                    {m.nodeCount} {m.nodeCount === 1 ? 'conceito' : 'conceitos'}
                  </span>
                </button>
                <button
                  className="hidden rounded p-1 text-secondary hover:text-primary group-hover:block"
                  title="Renomear"
                  onClick={() => void handleRename(m.id, m.name)}
                >
                  <Pencil size={12} />
                </button>
                <button
                  className="hidden rounded p-1 text-secondary hover:text-accent group-hover:block"
                  title="Exportar JSON"
                  onClick={() => void handleExport(m.id, m.name)}
                >
                  <Download size={12} />
                </button>
                <button
                  className="hidden rounded p-1 text-secondary hover:text-red-400 group-hover:block"
                  title="Apagar"
                  onClick={() => void handleDelete(m.id, m.name)}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
