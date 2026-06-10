import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MapCanvas } from './canvas/MapCanvas';
import { flushPendingSaves } from './db/repo';
import { useChatStore } from './store/useChatStore';
import { useMapStore } from './store/useMapStore';
import { SettingsModal } from './ui/SettingsModal';
import { TopBar } from './ui/TopBar';
import { SidePanel } from './ui/panel/SidePanel';

function EmptyState() {
  const createMap = useMapStore((s) => s.createMap);
  const loadForMap = useChatStore((s) => s.loadForMap);
  const [topic, setTopic] = useState('');

  const handleCreate = async () => {
    if (!topic.trim()) return;
    const id = await createMap(topic.trim(), topic.trim());
    await loadForMap(id);
  };

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold text-primary">O que você quer aprender?</h1>
      <p className="max-w-md text-sm text-secondary">
        Cada assunto vira um mapa vivo: converse com o tutor, veja o mapa crescer com a conversa,
        clique nos nós para aprofundar e revise no momento certo.
      </p>
      <div className="flex w-full max-w-md gap-2">
        <input
          autoFocus
          className="flex-1 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-primary outline-none placeholder:text-secondary focus:border-accent"
          placeholder="ex.: Fotossíntese, Revolução Francesa, Transformers…"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleCreate();
          }}
        />
        <button
          className="flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40"
          disabled={!topic.trim()}
          onClick={() => void handleCreate()}
        >
          <Plus size={15} /> Criar mapa
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const ready = useMapStore((s) => s.ready);
  const mapId = useMapStore((s) => s.mapId);
  const init = useMapStore((s) => s.init);
  const undo = useMapStore((s) => s.undo);
  const redo = useMapStore((s) => s.redo);
  const loadForMap = useChatStore((s) => s.loadForMap);

  useEffect(() => {
    void init().then(() => {
      const id = useMapStore.getState().mapId;
      if (id) void loadForMap(id);
    });
  }, [init, loadForMap]);

  useEffect(() => {
    window.addEventListener('beforeunload', flushPendingSaves);
    return () => window.removeEventListener('beforeunload', flushPendingSaves);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas text-secondary">
        Carregando…
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-canvas text-primary">
      <TopBar />
      <main className="flex min-h-0 flex-1">
        {mapId ? (
          <>
            <div className="min-w-0 flex-1">
              <MapCanvas />
            </div>
            <SidePanel />
          </>
        ) : (
          <div className="flex-1">
            <EmptyState />
          </div>
        )}
      </main>
      <SettingsModal />
    </div>
  );
}
