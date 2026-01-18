# FlowGraph Editor - Developer Guide

This document provides essential context for AI assistants and developers working on the FlowGraph codebase.

## Project Overview

FlowGraph is a high-performance, open-source mind mapping and graph editing tool built with React 19, TypeScript, and TailwindCSS. It runs entirely in the browser with local persistence via IndexedDB.

## Technology Stack

- **Framework:** React 19 with functional components and hooks
- **Language:** TypeScript (strict mode)
- **Styling:** TailwindCSS + CSS-in-JS for dynamic styles
- **Build Tool:** Vite
- **Storage:** IndexedDB (browser-local)
- **Icons:** lucide-react
- **Markdown:** react-markdown (GFM support)

## Project Structure

```
src/
├── features/graph/           # Core graph editing system
│   ├── GraphEditor.tsx       # Main orchestrator
│   ├── types.ts              # TypeScript interfaces
│   ├── config/               # Block, shape, and theme definitions
│   ├── hooks/                # State management hooks
│   ├── layout/               # Layout algorithms
│   ├── core/                 # Edge routing, spatial indexing
│   └── components/           # Graph-specific components
├── components/
│   ├── organisms/            # Complex components (GraphNode, EditNodeModal)
│   ├── molecules/            # Composite components (Edge, Toolbar)
│   └── atoms/                # Basic UI elements
├── shared/
│   ├── types/                # Common type definitions
│   ├── utils/                # Shared utilities
│   └── constants/            # Layout constants
└── hooks/                    # Global React hooks
```

## Key Files Reference

| Purpose | File |
|---------|------|
| Main types | `src/features/graph/types.ts` |
| Block definitions | `src/features/graph/config/blocks.ts` |
| Node shapes | `src/features/graph/config/shapes.ts` |
| Themes | `src/features/graph/config/themes.ts` |
| State management | `src/features/graph/hooks/use-graph-state.ts` |
| Persistence | `src/shared/utils/persistence.ts` |
| Layout algorithm | `src/features/graph/layout/mindmap-algorithm.ts` |
| Edge routing | `src/features/graph/core/connection/EdgeRouting.ts` |
| JSON Schema | `docs/flowgraph.schema.json` |

## Core Data Types

### NodeData
```typescript
interface NodeData {
  id: string;
  type: 'mindmap_node';
  label: string;
  position: { x: number; y: number };
  width: number;
  height: number;
  inputs: number;       // Legacy, keep 0
  outputs: number;      // Legacy, keep 0
  color?: string;       // Hex color
  handles?: ConnectorConfig;
  data?: {
    shape?: string;
    description?: string;
    imageUrl?: string;
    checklist?: ChecklistItem[];
  };
  status?: 'idle' | 'running' | 'success' | 'error';
  badges?: NodeBadges;
}
```

### EdgeData
```typescript
interface EdgeData {
  id: string;
  source: string;
  sourceHandle: number;
  sourceHandleSide?: 'top' | 'bottom' | 'left' | 'right';
  target: string;
  targetHandle: number;
  targetHandleSide?: 'top' | 'bottom' | 'left' | 'right';
  color?: string;
  collapsed?: boolean;
}
```

## Available Node Shapes

`standard`, `square`, `pill`, `soft`, `message`, `window`, `leaf_r`, `leaf_l`, `tech`, `bracket`

## Development Commands

```bash
npm install     # Install dependencies
npm run dev     # Start dev server
npm run build   # Production build
npm run lint    # Run ESLint
```

## Coding Conventions

1. **Components:** Functional components with hooks, PascalCase naming
2. **Hooks:** Prefix with `use`, camelCase (e.g., `useGraphState`)
3. **Types:** Interfaces over types, suffix with purpose (e.g., `NodeData`, `EdgeData`)
4. **State:** Use custom hooks for complex state logic
5. **Styling:** TailwindCSS classes, avoid inline styles except for dynamic values
6. **IDs:** Generate with `generateId()` from `src/shared/utils/id-generator.ts`

## Important Patterns

### Adding a New Node Feature
1. Update `NodeData` interface in `src/features/graph/types.ts`
2. Update JSON Schema in `docs/flowgraph.schema.json`
3. Implement rendering in `src/components/organisms/GraphNode.tsx`
4. Add editing UI in `src/components/organisms/EditNodeModal.tsx`

### Adding a New Shape
1. Add shape definition in `src/features/graph/config/shapes.ts`
2. Update `NodeShape` enum in JSON Schema

### Modifying State Management
1. State logic lives in `src/features/graph/hooks/use-graph-state.ts`
2. History (undo/redo) is managed alongside state
3. Persistence hooks auto-save to IndexedDB

## Testing Notes

- Current focus is on manual/visual testing
- JSON Schema validation covers data integrity
- Consider edge cases: empty graphs, 100+ nodes, collapsed subtrees

## AI Assistant Tips

1. **Read before edit:** Always read relevant files before making changes
2. **Check types:** The TypeScript types are the source of truth
3. **Schema sync:** Keep `types.ts` and `flowgraph.schema.json` in sync
4. **Test JSON:** Use the schema to validate any JSON examples
5. **Layout aware:** Node positions affect visual layout; use standard gaps (350px horizontal, 50-100px vertical)

## Related Documentation

- [JSON Mind Map Tutorial](docs/JSON-MINDMAP-TUTORIAL.md) - Complete guide for JSON manipulation
- [JSON Schema](docs/flowgraph.schema.json) - Formal schema specification
