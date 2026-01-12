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
  options: AIPlanOption[]; // Will now strictly contain 1 item
  isFinal?: boolean;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

// --- SCIENTIFIC KNOWLEDGE BASE (Condensed from provided text) ---
const MIND_MAP_SCIENCE_CONTEXT = `
**EXPERT KNOWLEDGE BASE: COGNITIVE ARCHITECTURE FOR LEARNING**

1. **Cognitive Foundations**:
   - **Dual Coding Theory (Paivio)**: Combine verbal and visual/spatial processing for retention.
   - **Cognitive Load Theory (Sweller)**: intrinsic (complexity), extrinsic (bad design), germane (schema construction).
   - **Gestalt Principles**: Proximity and Similarity facilitate grouping.
   - **Working Memory Limits (Cowan)**: Focus on 4±1 chunks. Don't overload a single branch.

2. **Structural Taxonomy**:
   - **Radial (Buzan)**: Best for brainstorming/starting. Central image, organic branches, 5-7 max per level.
   - **Concept Maps (Novak)**: Best for complex logic. Hierarchical, labeled connections (verbs).
   - **Zettelkasten**: Atomic notes, network graph, emerging clusters.

3. **Design Principles**:
   - **Bertin’s Visual Variables**: Position is #1 for hierarchy. Color (Hue) for categorization.
   - **Branching Factor**: Optimum 5-7 branches. Deep > Wide for insight.
   - **Labels**: Concrete nouns/verbs. Short. Use descriptions for details.

4. **Strategy**:
   - **Active Creation**: Generates effect size g=0.72 vs studying (g=0.43).
   - **Evolution**: Start simple (Radial), evolve to Network/System.
   - **Gaps**: Look for "blind spots" between clusters.
`;

/**
 * Generates the SINGLE BEST interactive plan based on cognitive science.
 */
export const generateMindMapStructure = async (
  prompt: string,
  currentNodes: NodeData[] = [],
  currentEdges: EdgeData[] = [],
  history: ChatMessage[] = []
): Promise<AIInteractiveResponse> => {
  
  // 1. Prepare Context
  const simpleNodes = currentNodes.map(n => ({ id: n.id, label: n.label }));
  const contextString = simpleNodes.length > 0 
    ? `EXISTING STRUCTURE: ${JSON.stringify(simpleNodes)}.` 
    : "CONTEXT: Blank Canvas.";

  // 2. Define Schema - We force a list of exactly 1 option to guide the user firmly
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING, description: "A strategic follow-up question to guide the user's next thought process (e.g. 'Now that we mapped X, should we explore Y?')." },
      isFinal: { type: Type.BOOLEAN, description: "True only if the map is comprehensive and deep." },
      options: {
        type: Type.ARRAY,
        description: "Return exactly ONE optimal plan.",
        items: {
          type: Type.OBJECT,
          properties: {
            label: { type: Type.STRING, description: "Title of this structural expansion (e.g. 'Core Foundation')." },
            reasoning: { type: Type.STRING, description: "Explain WHY this structure works using the provided scientific principles (e.g. 'Grouped into 4 chunks to respect Working Memory...')." },
            nodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                  description: { type: Type.STRING },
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

  const historyText = history.map(h => `${h.role === 'user' ? 'USER' : 'ARCHITECT'}: ${h.text}`).join('\n');

  const fullPrompt = `
    You are an **Expert Cognitive Architect** specializing in Knowledge Visualization.
    
    ${MIND_MAP_SCIENCE_CONTEXT}

    **OBJECTIVE**: 
    Create the **single best structural update** for the user's mind map based on their input.
    Do not overwhelm with choices. Provide the optimal scientific path.
    
    **CURRENT STATE**:
    ${contextString}

    **INTERVIEW HISTORY**:
    ${historyText}

    **USER INPUT**: "${prompt}"

    **INSTRUCTIONS**:
    1. **Analyze** the user's intent through the lens of Cognitive Load Theory.
    2. **Design** a structure that uses Chunking (4±1 items) and distinct categories.
    3. **Generate** a plan with specific Nodes and Edges.
       - If starting: Create a strong Central Topic + 3-5 distinct Primary Branches (Radial Layout).
       - If expanding: Add depth to a specific branch (Hierarchical).
       - Use **Markdown** in descriptions for details.
       - Assign **Colors** strategically (Categorical or Sequential).
       - Assign **Shapes** to differentiate types of information (e.g., 'pill' for core concepts, 'standard' for details).
    4. **Explain** your design choice in the 'reasoning' field, citing principles (e.g., "Used radial layout for brainstorming efficiency").
    5. **Ask** a collaborative follow-up question to keep the flow going (e.g., "I've laid out the main pillars. Shall we drill down into X?").
    
    Return EXACTLY ONE option in the 'options' array.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        systemInstruction: "You are a precise, scientifically-grounded Mind Map Architect. You prioritize structural clarity and cognitive ergonomics.",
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
      question: rawData.question || "Ready for the next step?",
      options: processedOptions,
      isFinal: rawData.isFinal || false
    };

  } catch (error) {
    console.error("Gemini AI Error:", error);
    throw new Error("AI Processing failed.");
  }
};
