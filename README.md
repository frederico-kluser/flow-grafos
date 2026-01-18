# 🧠 FlowGraph Editor

**The Infinite Workspace for Free Thinking.**  
*Open Source. Ad-Free. Private. Forever.*

![FlowGraph Preview](https://via.placeholder.com/800x400?text=FlowGraph+Editor+Preview)

## 🌟 The Mission: Democratizing Thought

Professional mind mapping and diagramming tools are often locked behind expensive monthly subscriptions, feature gates, or cluttered with intrusive advertisements. We believe that **organizing your thoughts shouldn't have a price tag.**

**FlowGraph** is a manifesto for accessible knowledge tools. It creates a professional-grade, infinite canvas environment that runs entirely in your browser, for free, without tracking you.

### Why FlowGraph?

*   **🚫 No Ads, No Trackers:** Your focus is sacred. We don't sell your data or distract you with banners.
*   **💸 100% Free & Open Source:** Built by the community, for the community. No "Pro Plans". You get all features unlocked from day one.
*   **🔒 Privacy First:** Your maps are saved locally in your browser (IndexedDB) or as JSON files on your disk. We don't have servers reading your ideas.
*   **🌍 Accessible:** Available in English, Portuguese, and Spanish.

---

## ✨ Power Features

### 🎨 The Infinite Canvas
A smooth, high-performance vector workspace that grows with your ideas.
*   **Drag & Drop:** Attach Markdown (`.md`) or Text (`.txt`) files directly to nodes to add context.
*   **Smart Snapping:** Auto-alignment keeps your maps clean and organized.
*   **Customization:** Edit shapes, colors, icons, and text styles to fit your mental model.

### 🤖 AI Architect (Scientific Mind Mapping)
We don't just generate text; we build structure based on **Cognitive Science**.
*   **Dual Coding & Gestalt:** The AI structures maps using color coding and spatial grouping to improve memory retention.
*   **Manual Bridge:** Don't have an API Key? No problem. FlowGraph generates the prompt for you to use in ChatGPT, Claude, or DeepSeek, and imports the result automatically. **Democratizing AI access.**

### 🎵 Lo-Fi Focus Mode
Deep work requires the right environment.
*   **Integrated Player:** Built-in YouTube player optimized for Lo-Fi streams (default: Lofi Girl).
*   **Ambience Control:** Adjust volume and video opacity directly from the canvas to create your perfect "Flow State".

### 🛠️ Professional Toolset
*   **Visual Validation:** Instantly see disconnected nodes or logic errors.
*   **Presentation Mode:** Hide the UI for clean screenshots or presentations.
*   **Checklists:** Turn nodes into actionable task lists.
*   **History:** Robust Undo/Redo system.

---

## 🚀 Getting Started

You can run FlowGraph locally in minutes.

### Prerequisites
*   Node.js (v18 or higher)
*   npm or yarn

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/flowgraph-editor.git

# 2. Enter the directory
cd flowgraph-editor

# 3. Install dependencies
npm install

# 4. Start the development server
npm start
```

## 📖 How to Use

1.  **Create:** Double-click anywhere to create a node. Right-click for the context menu.
2.  **Connect:** Drag from the handles (dots) on the sides of a node to connect it to another.
    *   *Pro Tip:* Dragging to an empty space automatically creates a new linked topic.
3.  **Focus:** Click the 🎧 headphones icon to toggle Lo-Fi Mode.
4.  **AI:** Use the sparkly input bar at the bottom to ask for a structure (e.g., "Plan a marketing strategy for a coffee shop").
5.  **Save:** Click the folder icon to manage your projects. Download `.json` backups to keep your data safe forever.

---

## 🤝 Contributing

This project belongs to everyone. We welcome contributions of all kinds:
*   🐛 **Bug Reports:** Found a glitch? Let us know.
*   💡 **Feature Ideas:** What would make your thinking process better?
*   💻 **Code:** Pull requests are highly encouraged!

## 📚 Technical Documentation

For power users who want to create mind maps by directly manipulating JSON files:

*   **[JSON Mind Map Tutorial](docs/JSON-MINDMAP-TUTORIAL.md)** - Complete technical guide covering:
    *   Full JSON schema specification
    *   All 10 node shapes (standard, pill, tech, etc.)
    *   Color system and theme integration
    *   Checklists, Markdown descriptions, and images
    *   Edge connections and handle positioning
    *   Practical examples from minimal to advanced
    *   Troubleshooting and best practices

*   **[JSON Schema](docs/flowgraph.schema.json)** - Validate your JSON files with the official schema

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<p align="center">
  Built with ❤️ using <strong>React 19</strong>, <strong>TypeScript</strong>, and <strong>TailwindCSS</strong>.
</p>