# FlowGraph - Claude Code Context

## Project Overview

FlowGraph is an open-source, browser-based mind mapping editor built with React 19, TypeScript, and TailwindCSS. It features AI-powered map generation via Google Gemini.

## Tech Stack

- **Frontend:** React 19 + TypeScript
- **Styling:** TailwindCSS
- **AI:** Google Gemini (gemini-3-flash-preview for text, gemini-2.5-flash-image for images)
- **Storage:** IndexedDB (local browser storage)
- **Build:** Vite

## Key Directories

```
src/
├── features/
│   ├── graph/           # Core mind map logic
│   │   ├── types.ts     # NodeData, EdgeData, FlowProject interfaces
│   │   ├── config/      # Shapes (10), Themes (8)
│   │   └── layout/      # Auto-layout algorithms
│   └── ai/
│       └── gemini.ts    # AI integration, color commands, modification detection
├── shared/
│   └── utils/
│       ├── color.ts     # Dracula palette, color utilities
│       ├── persistence.ts # IndexedDB operations
│       └── id-generator.ts
├── components/          # React UI components
│   ├── atoms/
│   ├── molecules/
│   └── organisms/
└── hooks/               # Custom React hooks (useTheme, etc.)
docs/
├── flowgraph.schema.json    # JSON Schema for validation
├── JSON_FORMAT_GUIDE.md     # Complete JSON format tutorial
└── JSON_SCHEMA.md           # Legacy documentation
```

## Core Data Types

### FlowProject (Root)
```typescript
interface FlowProject {
  id: string;
  version: string;  // "1.0.0"
  metadata: { name, createdAt, lastModified };
  mode: "mindmap";
  viewport: { x, y, zoom };
  nodes: NodeData[];
  edges: EdgeData[];
  config?: { backgroundColor?: string };
}
```

### NodeData
```typescript
interface NodeData {
  id: string;
  type: "mindmap_node";
  label: string;
  position: { x, y };
  width: number;  // default: 256
  height: number; // default: 100
  inputs: 0;      // legacy
  outputs: 0;     // legacy
  handles?: { top, bottom, left, right };
  color?: string; // hex
  data?: {
    description?: string;  // Markdown
    imageUrl?: string;
    shape?: "standard" | "pill" | "square" | "soft" | "message" | "window" | "leaf_r" | "leaf_l" | "tech" | "bracket";
    checklist?: ChecklistItem[];
  };
}
```

### EdgeData
```typescript
interface EdgeData {
  id: string;
  source: string;
  sourceHandle: number;
  sourceHandleSide?: "top" | "bottom" | "left" | "right";
  target: string;
  targetHandle: number;
  targetHandleSide?: "top" | "bottom" | "left" | "right";
  color?: string;
  collapsed?: boolean;  // Hide target subtree
}
```

## Color System

### Dracula Palette (Default)
- Purple: `#bd93f9`
- Pink: `#ff79c6`
- Cyan: `#8be9fd`
- Green: `#50fa7b`
- Orange: `#ffb86c`
- Red: `#ff5555`
- Yellow: `#f1fa8c`

### Supported Color Names (PT/EN)
Colors can be referenced by name in AI commands:
- PT: azul, vermelho, verde, amarelo, roxo, rosa, laranja, ciano, magenta, preto, branco, cinza
- EN: blue, red, green, yellow, purple, pink, orange, cyan, black, white, gray

## AI Integration

The AI system (`src/features/ai/gemini.ts`) handles:
1. **Map Generation:** Creates structured maps using cognitive science principles
2. **Modification Commands:** Parses color/shape change requests
3. **Image Generation:** Creates iconic images for ~20% of nodes

### Modification Detection
The function `isModificationCommand(prompt)` checks if user wants to modify existing nodes rather than create new content.

### Color Commands
Simple commands like "mude a cor para azul" are parsed locally without AI call.

## Layout Algorithm

- `HORIZONTAL_GAP = 300px` (parent to child)
- `VERTICAL_GAP = 50px` (between siblings)
- Root node typically has ID "root"
- Children are balanced between left and right branches

## Key Commands

### Development
```bash
npm install    # Install dependencies
npm start      # Dev server
npm run build  # Production build
npm run lint   # ESLint check
```

### Keyboard Shortcuts
- `Tab`: Create child node
- `Enter`: Create sibling node
- `Delete`: Remove selected
- `Ctrl+Z/Y`: Undo/Redo
- `Ctrl+C/V`: Copy/Paste

## Testing Notes

- No formal test suite currently
- Manual testing via browser
- JSON validation via schema: `docs/flowgraph.schema.json`

## Common Tasks

### Add new node shape
1. Edit `src/features/graph/config/shapes.ts`
2. Add to `NODE_SHAPES` array with id, name, className

### Add new theme
1. Edit `src/features/graph/config/themes.ts`
2. Add to `THEMES` array with id, name, colors

### Add new color name for AI
1. Edit `src/features/ai/gemini.ts`
2. Add to `COLOR_NAME_TO_HEX` and `colorNames` array in `isModificationCommand`

## Documentation

- User-facing: `README.md`
- JSON Format: `docs/JSON_FORMAT_GUIDE.md` (comprehensive technical guide)
- JSON Schema: `docs/flowgraph.schema.json`
