import { GoogleGenAI, Type } from "@google/genai";
import { NodeData, EdgeData } from "../graph/types";
import { generateId } from "../../shared/utils/id-generator";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = "gemini-3-flash-preview";

export interface AIPlanOption {
  label: string;
  reasoning: string;
  nodes: NodeData[];
  edges: EdgeData[];
}

export interface AIInteractiveResponse {
  question: string;
  options: AIPlanOption[]; 
  isFinal?: boolean;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

// --- SCIENTIFIC KNOWLEDGE BASE ---
const EXPERT_KNOWLEDGE = `
**COGNITIVE SCIENCE & VISUALIZATION PROTOCOLS**:

1. **Dual Coding Theory (Paivio)**: 
   - Combine verbal labels with distinct visual shapes to double retention pathways.
   - USE 'shape' properties strategically: 
     - 'pill' for Core Concepts (Stand out).
     - 'standard' for Data/Facts.
     - 'message' for Comments/Insights.
     - 'square' for Rigid Definitions.

2. **Cognitive Load Theory (Sweller)**:
   - **Chunking**: Never exceed 5-7 items per parent node. If more, create a sub-category node.
   - **Hierarchy**: General concepts at top/center, specific details at periphery.

3. **Gestalt Principles**:
   - **Similarity**: Use the same 'color' for nodes in the same semantic branch to imply relationship.
   - **Proximity**: Group related ideas physically close (layout engine handles this, but structure matters).

4. **Structural Architectures**:
   - **Radial (Buzan)**: Best for NEW maps. Central Root + 3-5 distinct Primary Branches.
   - **Hierarchical (Novak)**: Best for DEEPENING a specific topic. Concept -> Connector -> Sub-concept.
   - **Network**: Cross-linking existing nodes (if context implies connections).

5. **Color Strategy**:
   - Use distinct colors (#EF4444, #3B82F6, #10B981, #F59E0B) for different primary branches.
   - Inherit parent color for children to maintain 'germane load' (schema formation).
`;

/**
 * Generates the SINGLE BEST structural update based on scientific principles.
 * No interview loop. Immediate execution.
 */
export const generateMindMapStructure = async (
  prompt: string,
  currentNodes: NodeData[] = [],
  currentEdges: EdgeData[] = [],
  history: ChatMessage[] = [] // Kept for interface compatibility, but less used in one-shot
): Promise<AIInteractiveResponse> => {
  
  // 1. Analyze Context
  const isNewMap = currentNodes.length <= 1; // 0 or just Root
  
  const simpleNodes = currentNodes.map(n => ({ id: n.id, label: n.label, type: n.type }));
  const contextString = isNewMap 
    ? "CONTEXT: STARTING A NEW PROJECT. Canvas is effectively empty." 
    : `CONTEXT: EXPANDING EXISTING MAP. Current Nodes: ${JSON.stringify(simpleNodes)}.`;

  // 2. Define Schema
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING, description: "A brief, 1-sentence scientific explanation of the generated structure (e.g. 'Applied Radial Hierarchy with 4 distinct chunks')." },
      options: {
        type: Type.ARRAY,
        description: "Return exactly ONE optimal plan.",
        items: {
          type: Type.OBJECT,
          properties: {
            label: { type: Type.STRING, description: "Action Name (e.g. 'Generate Core Structure')." },
            reasoning: { type: Type.STRING, description: "Explain the cognitive science behind this layout (reference Sweller, Paivio, or Gestalt)." },
            nodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                  description: { type: Type.STRING, description: "Markdown content. Keep it concise." },
                  color: { type: Type.STRING },
                  shape: { type: Type.STRING, enum: ['standard', 'pill', 'square', 'soft', 'message', 'window', 'leaf_r', 'leaf_l', 'tech', 'bracket'] }
                },
                required: ["id", "label"]
              }
            },
            edges: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  source: { type: Type.STRING },
                  target: { type: Type.STRING },
                  direction: { type: Type.STRING, enum: ["left", "right", "top", "bottom"] }
                },
                required: ["source", "target"]
              }
            }
          },
          required: ["label", "reasoning", "nodes", "edges"]
        }
      }
    },
    required: ["question", "options"]
  };

  const fullPrompt = `
    You are an **Expert Knowledge Architect** implementing the Science of Learning.
    
    ${EXPERT_KNOWLEDGE}

    **CURRENT STATE**:
    ${contextString}

    **USER GOAL**: "${prompt}"

    **EXECUTION INSTRUCTIONS**:
    1. **Analyze** the User Goal.
    2. **Apply** the principles above to design the OPTIMAL structure.
       - If New Map: Create a 'pill' shape Central Topic (if missing) and 4-6 primary branches using 'standard' or 'soft' shapes. Use distinct colors for each branch.
       - If Expanding: Identify the most relevant existing node to attach to. If ambiguous, attach to the Root. Create a sub-hierarchy.
    3. **Content**: Use Markdown in descriptions to add value (lists, bold text).
    4. **Output**: Generate a single, comprehensive plan in the JSON format. Do not ask questions. Build the map.

    **CRITICAL**: 
    - Reuse existing node IDs if attaching to them.
    - Generate NEW unique IDs (e.g. 'n_${Date.now()}_1') for new nodes.
    - Ensure every new node is connected via an edge.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const rawData = JSON.parse(response.text || "{}") as any;

    if (!rawData.options || !Array.isArray(rawData.options)) {
      throw new Error("Invalid AI response structure");
    }

    // Transform to App Types
    const processedOptions: AIPlanOption[] = rawData.options.map((opt: any) => ({
      label: opt.label,
      reasoning: opt.reasoning || "Optimized for cognitive clarity.",
      nodes: opt.nodes.map((n: any) => ({
        id: n.id,
        type: 'mindmap_node',
        label: n.label,
        position: { x: 0, y: 0 }, // Layout engine handles this
        width: 256,
        height: 100,
        handles: { top: 1, bottom: 1, left: 1, right: 1 },
        inputs: 0,
        outputs: 0,
        color: n.color || '#6366f1',
        data: { 
            description: n.description || '',
            shape: n.shape || 'standard'
        }
      })),
      edges: opt.edges.map((e: any) => {
         const dir = e.direction || 'right';
         let sSide: any='right', tSide: any='left';
         switch(dir) {
            case 'right': sSide='right'; tSide='left'; break;
            case 'left': sSide='left'; tSide='right'; break;
            case 'top': sSide='top'; tSide='bottom'; break;
            case 'bottom': sSide='bottom'; tSide='top'; break;
         }
         return {
            id: generateId(),
            source: e.source,
            target: e.target,
            sourceHandle: 0, targetHandle: 0,
            sourceHandleSide: sSide, targetHandleSide: tSide
         };
      })
    }));

    return {
      question: rawData.question,
      options: processedOptions,
      isFinal: true // Always final in one-shot mode
    };

  } catch (error) {
    console.error("Gemini AI Error:", error);
    throw new Error("AI Processing failed.");
  }
};
