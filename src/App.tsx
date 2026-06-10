import { useEffect } from 'react';
import { MapCanvas } from './canvas/MapCanvas';
import { useMapStore } from './store/useMapStore';

/** Shell provisório do M5 — TopBar/painéis reais chegam nos próximos marcos. */
export default function App() {
  const ready = useMapStore((s) => s.ready);
  const mapId = useMapStore((s) => s.mapId);
  const init = useMapStore((s) => s.init);
  const createMap = useMapStore((s) => s.createMap);
  const relayoutAll = useMapStore((s) => s.relayoutAll);
  const undo = useMapStore((s) => s.undo);
  const redo = useMapStore((s) => s.redo);
  const applyPatch = useMapStore((s) => s.applyPatch);

  useEffect(() => {
    void init();
  }, [init]);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas text-secondary">
        Carregando…
      </div>
    );
  }

  const seedPatch = () => {
    applyPatch(
      [
        { op: 'add_node', id: 'n-foto', label: 'Fotossíntese', summary: 'Conversão de luz em energia química' },
        { op: 'add_node', label: 'Fase Clara', summary: 'Ocorre nos tilacoides', parentId: 'n-foto', status: 'learning' },
        { op: 'add_node', id: 'n-calvin', label: 'Ciclo de Calvin', summary: 'Fixação de carbono no estroma', parentId: 'n-foto' },
        { op: 'suggest_node', label: 'Fotorrespiração', summary: 'Processo concorrente', parentId: 'n-foto', reason: 'Lacuna comum ao estudar fotossíntese' },
        { op: 'add_edge', source: 'n-fase-clara', target: 'n-calvin', kind: 'crosslink', label: 'fornece ATP para' },
      ],
      'ai',
    );
  };

  return (
    <div className="flex h-screen flex-col bg-canvas text-primary">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-surface px-3">
        <span className="font-semibold">Mapa Vivo</span>
        <div className="flex-1" />
        {mapId ? (
          <>
            <button className="rounded bg-surface-hover px-2 py-1 text-sm" onClick={seedPatch}>
              patch de teste
            </button>
            <button className="rounded bg-surface-hover px-2 py-1 text-sm" onClick={undo}>
              ↶
            </button>
            <button className="rounded bg-surface-hover px-2 py-1 text-sm" onClick={redo}>
              ↷
            </button>
            <button className="rounded bg-surface-hover px-2 py-1 text-sm" onClick={relayoutAll}>
              Reorganizar
            </button>
          </>
        ) : (
          <button
            className="rounded bg-accent px-3 py-1 text-sm text-white hover:bg-accent-hover"
            onClick={() => void createMap('Fotossíntese', 'fotossíntese')}
          >
            Criar mapa de teste
          </button>
        )}
      </header>
      <main className="min-h-0 flex-1">
        {mapId ? (
          <MapCanvas />
        ) : (
          <div className="flex h-full items-center justify-center text-secondary">
            Crie um mapa para começar.
          </div>
        )}
      </main>
    </div>
  );
}
