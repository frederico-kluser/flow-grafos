import { selectDueNodes } from '../../core/fsrs';
import { useMapStore, type PanelTab } from '../../store/useMapStore';
import { ChatTab } from './ChatTab';
import { NodeTab } from './NodeTab';
import { ReviewTab } from './ReviewTab';

const TABS: { id: PanelTab; label: string }[] = [
  { id: 'chat', label: 'Chat' },
  { id: 'node', label: 'Nó' },
  { id: 'review', label: 'Revisão' },
];

export function SidePanel() {
  const panelTab = useMapStore((s) => s.panelTab);
  const setPanelTab = useMapStore((s) => s.setPanelTab);
  const nodes = useMapStore((s) => s.nodes);
  const dueCount = selectDueNodes(nodes, Date.now()).length;

  return (
    <aside className="flex w-[400px] shrink-0 flex-col border-l border-border bg-canvas">
      <nav className="flex shrink-0 border-b border-border bg-surface">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`relative flex-1 px-3 py-2 text-sm font-medium transition-colors ${
              panelTab === tab.id
                ? 'border-b-2 border-accent text-accent'
                : 'text-secondary hover:text-primary'
            }`}
            onClick={() => setPanelTab(tab.id)}
          >
            {tab.label}
            {tab.id === 'review' && dueCount > 0 && (
              <span className="absolute -mt-1 ml-1 rounded-full bg-status-learning px-1.5 text-[10px] font-bold text-white">
                {dueCount}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="min-h-0 flex-1">
        {panelTab === 'chat' && <ChatTab />}
        {panelTab === 'node' && <NodeTab />}
        {panelTab === 'review' && <ReviewTab />}
      </div>
    </aside>
  );
}
