import React from 'react';
import { GraphEditor } from './src/features/graph/GraphEditor';

/**
 * Root Application component.
 */
function App() {
  return (
    <div className="w-full h-screen bg-gray-50 dark:bg-gray-950">
      <GraphEditor />
    </div>
  );
}

export default App;