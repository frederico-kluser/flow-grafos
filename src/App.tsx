import React from 'react';
import { GraphEditor } from './features/graph/GraphEditor';

/**
 * Root Application component.
 */
function App() {
  return (
    // bg-canvas uses var(--bg-canvas) defined in index.html
    // text-primary uses var(--text-primary)
    <div className="w-full h-screen bg-canvas text-primary transition-colors duration-300">
      <GraphEditor />
    </div>
  );
}

export default App;