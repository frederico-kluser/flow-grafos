# FlowGraph Memory Structure Documentation

This document describes the JSON structure used to control the system memory of the FlowGraph Editor. This file serves as the "Source of Truth" for the application state.

## Root Object: `FlowProject`

The root of the JSON file represents a single project state.

```json
{
  "version": "1.0.0",
  "metadata": { ... },
  "viewport": { ... },
  "nodes": [ ... ],
  "edges": [ ... ]
}
```

### Fields

| Field | Type | Description |
| :--- | :--- | :--- |
| `version` | `string` | The schema version (e.g., "1.0.0"). Used for future backward compatibility. |
| `metadata` | `Object` | Information about the project itself. |
| `viewport` | `Object` | The state of the user's camera/canvas (zoom and position). |
| `nodes` | `Array` | A list of all blocks/cards in the graph. |
| `edges` | `Array` | A list of all connections (wires) between nodes. |

---

## 1. Metadata Object

Stores descriptive information about the save file.

```json
"metadata": {
  "name": "My Automation Flow",
  "createdAt": 1715432100000,
  "lastModified": 1715435000000
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `name` | `string` | The display name of the project. |
| `createdAt` | `number` | Timestamp (ms) of creation. |
| `lastModified` | `number` | Timestamp (ms) of the last save. |

---

## 2. Viewport Object

Controls where the camera is looking when the file is loaded.

```json
"viewport": {
  "x": -150.5,
  "y": 300.0,
  "zoom": 1.2
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `x` | `number` | Horizontal offset (pan) in pixels. |
| `y` | `number` | Vertical offset (pan) in pixels. |
| `zoom` | `number` | Scale factor (0.1 to 3.0). `1.0` is default size. |

---

## 3. Node Object

Represents a single block in the graph.

```json
{
  "id": "abc-123",
  "type": "trigger",
  "label": "Start Process",
  "position": { "x": 100, "y": 200 },
  "width": 256,
  "height": 140,
  "inputs": 0,
  "outputs": 1,
  "status": "idle",
  "data": {
    "customSetting": "value"
  }
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique identifier. Must be unique across the entire `nodes` array. |
| `type` | `string` | The logic type. Must match a key in `BLOCK_REGISTRY` (e.g., `trigger`, `action`, `condition`). |
| `label` | `string` | The title text displayed on the card header. |
| `position` | `{x, y}` | The absolute coordinate on the infinite canvas. |
| `width` | `number` | Visual width (pixels). Usually `256`. |
| `height` | `number` | Visual height (pixels). Calculated automatically by content, but saved for restoration. |
| `inputs` | `number` | Number of input handles (left side). |
| `outputs` | `number` | Number of output handles (right side). |
| `status` | `string` | Optional. `idle` \| `running` \| `success` \| `error`. |
| `data` | `Object` | Optional. Key-value pairs for internal block logic (e.g., API URLs, settings). |

---

## 4. Edge Object

Represents a connection wire between two nodes.

```json
{
  "id": "edge-xyz",
  "source": "abc-123",
  "sourceHandle": 0,
  "target": "def-456",
  "targetHandle": 0
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique identifier for the connection. |
| `source` | `string` | The `id` of the Node where the connection starts (Output). |
| `sourceHandle` | `number` | The index (0-based) of the specific output handle used. |
| `target` | `string` | The `id` of the Node where the connection ends (Input). |
| `targetHandle` | `number` | The index (0-based) of the specific input handle used. |

---

## Minimal Example File

```json
{
  "version": "1.0.0",
  "metadata": {
    "name": "Simple Flow",
    "createdAt": 1715432100000,
    "lastModified": 1715435000000
  },
  "viewport": {
    "x": 0,
    "y": 0,
    "zoom": 1
  },
  "nodes": [
    {
      "id": "1",
      "type": "trigger",
      "label": "Start",
      "position": { "x": 100, "y": 100 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 1
    }
  ],
  "edges": []
}
```
