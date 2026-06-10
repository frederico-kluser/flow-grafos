import { LayoutGrid, Redo2, Settings, Sparkles, Undo2 } from 'lucide-react';
import { useMapStore } from '../store/useMapStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { MapSwitcher } from './MapSwitcher';
import { ModelPicker } from './ModelPicker';

export function TopBar() {
  const mapId = useMapStore((s) => s.mapId);
  const undoStack = useMapStore((s) => s.undoStack);
  const redoStack = useMapStore((s) => s.redoStack);
  const undo = useMapStore((s) => s.undo);
  const redo = useMapStore((s) => s.redo);
  const relayoutAll = useMapStore((s) => s.relayoutAll);
  const openSettings = useSettingsStore((s) => s.openSettings);

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-surface px-3">
      <span className="mr-1 flex items-center gap-1.5 font-semibold text-primary">
        <Sparkles size={16} className="text-accent" />
        Mapa Vivo
      </span>

      <MapSwitcher />

      <div className="flex-1" />

      {mapId && (
        <>
          <button
            className="rounded-lg p-2 text-secondary hover:bg-surface-hover hover:text-primary disabled:opacity-30"
            title="Desfazer (Ctrl+Z)"
            disabled={undoStack.length === 0}
            onClick={undo}
          >
            <Undo2 size={15} />
          </button>
          <button
            className="rounded-lg p-2 text-secondary hover:bg-surface-hover hover:text-primary disabled:opacity-30"
            title="Refazer (Ctrl+Shift+Z)"
            disabled={redoStack.length === 0}
            onClick={redo}
          >
            <Redo2 size={15} />
          </button>
          <button
            className="flex items-center gap-1.5 rounded-lg p-2 text-secondary hover:bg-surface-hover hover:text-primary"
            title="Reorganizar o layout do mapa inteiro"
            onClick={relayoutAll}
          >
            <LayoutGrid size={15} />
          </button>
        </>
      )}

      <ModelPicker />

      <button
        className="rounded-lg p-2 text-secondary hover:bg-surface-hover hover:text-primary"
        title="Configurações"
        onClick={openSettings}
      >
        <Settings size={15} />
      </button>
    </header>
  );
}
