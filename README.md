# FlowGraph Editor

A high-performance, node-based graph editor inspired by MindMeister and n8n. Built with React 19, TypeScript, and TailwindCSS.

![FlowGraph Screenshot](https://via.placeholder.com/800x400?text=FlowGraph+Preview)

## ✨ Features

- **🎨 Infinite Canvas**: Smooth pan and zoom with a dot-grid background.
- **🔗 Smart Connections**: 
  - Cubic bezier curves.
  - **Bidirectional Linking**: Drag from Output to Input OR Input to Output.
  - **Auto-Snap**: Drop a line on a node body to auto-connect.
- **🛡️ Validation System**: 
  - Automatically detects disconnected nodes.
  - Prevents simulation if logic is broken.
  - Visual error badges with tooltips.
- **▶️ Simulation Mode**: Mock execution flow with visual status indicators (Running, Success).
- **🏗 Atomic Design**: Structured into Atoms, Molecules, and Organisms for maintainability.
- **🌗 Dark/Light Mode**: Fully supported theming.
- **⌨️ Keyboard Shortcuts**: Undo/Redo (Ctrl+Z/Y), Delete, Save (Ctrl+S).

## 📂 Architecture & Atomic Design

The project structure enforces separation of concerns:

- **`components/`**
  - **`atoms/`**: Smallest units (`Handle`, `Badge`).
  - **`molecules/`**: Composition of atoms (`GraphControls`, `GraphToolbar`, `Edge`, `NodeHeader`).
  - **`organisms/`**: Complex logic units (`GraphNode`, `ContextMenu`).
  - **`templates/`**: Page layouts (`GraphEditor`).
- **`hooks/`**: Business logic.
  - `useGraphState.ts`: History (Undo/Redo) and CRUD operations.
  - `useGraphValidation.ts`: Logic for checking graph integrity.
  - `useViewport.ts`: Pan/Zoom math.
- **`config/`**:
  - `blocks.ts`: The **Registry** of all available block types using the Builder pattern.

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn

### Installation

```bash
npm install
npm start
```

## 📖 Usage Guide

1. **Add Node**: Right-click anywhere on the canvas.
2. **Move Node**: Click and drag a node header.
3. **Connect**: 
   - Click an **Output (Right)** handle and drag to an **Input (Left)**.
   - OR Click an **Input (Left)** handle and drag backward to an **Output (Right)**.
4. **Validation**: If a node has inputs but no connection, a red dot appears. Hover over the dot or the Play button to see the error.
5. **Simulation**: Click the Play button (bottom right) to animate the flow. (Disabled if validation fails).
6. **Edit**: Double-click a node to change its name or type.

## 🛠 Extending

### Adding a New Block Type

1. Open `config/blocks.ts`.
2. Use the `BlockBuilder` to define the schema:

```typescript
const newBlock = new BlockBuilder('my_block', 'My New Block')
  .setGroup('Custom', '#FF0000', StarIcon)
  .setInputs(2)
  .setOutputs(1)
  .build();
```

## 📄 License

MIT