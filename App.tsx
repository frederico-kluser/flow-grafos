import React from 'react';
import { GraphEditor } from './components/templates/GraphEditor';

/**
 * Root Application component.
 *
 * @returns {JSX.Element} The rendered app.
 */
function App() {
  return (
    <div className="w-full h-screen bg-gray-50">
      <GraphEditor />
    </div>
  );
}

export default App;
