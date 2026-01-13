import React from 'react';
import { GraphEditor } from './features/graph/GraphEditor';

/**
 * Root Application component.
 */
function App() {
  return (
    <div className="w-full h-screen bg-[#f8f8f2] dark:bg-[#282a36]">
      <GraphEditor />
    </div>
  );
}

export default App;