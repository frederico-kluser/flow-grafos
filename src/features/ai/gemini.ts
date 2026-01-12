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
}

/**
 * Generates an interactive plan with multiple options for the user to choose from.
 * Each option contains the pre-calculated node/edge updates.
 */
export const generateMindMapStructure = async (
  prompt: string,
  currentNodes: NodeData[] = [],
  currentEdges: EdgeData[] = []
): Promise<AIInteractiveResponse> => {
  
  // 1. Prepare Context
  const simpleNodes = currentNodes.map(n => ({ id: n.id, label: n.label }));
  const simpleEdges = currentEdges.map(e => ({ source: e.source, target: e.target }));
  
  const contextString = simpleNodes.length > 0 
    ? `EXISTING CONTEXT: ${JSON.stringify({ nodes: simpleNodes, edges: simpleEdges })}.` 
    : "CONTEXT: New Empty Map.";

  // 2. Define Schema for Collaborative Interaction
  // The AI must return a Question and a list of Options.
  // Each Option has a label and the ACTUAL graph changes (nodes/edges) to apply if selected.
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING, description: "The next strategic question to ask the user to guide the map creation." },
      options: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            label: { type: Type.STRING, description: "Short text for the button (e.g. 'Add Marketing Branch')." },
            reasoning: { type: Type.STRING, description: "Why this option is good." },
            nodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                  description: { type: Type.STRING },
                  color: { type: Type.STRING }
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
          required: ["label", "nodes", "edges"]
        }
      }
    },
    required: ["question", "options"]
  };

  // 3. Prompt Engineering
  const fullPrompt = `
    You are an Interactive Mind Map Architect.
    
    User Request: "${prompt}"
    ${contextString}

    **GOAL**: Do not just build the whole map at once. Build it collaboratively.
    1. Analyze the user request.
    2. Propose 2 to 4 distinct "Next Steps" or "Branches" to add.
    3. For EACH option, **pre-calculate the Nodes and Edges** that would be added if the user clicks that button.
    4. Ask a question to guide the user to the next step.

    **Rules for Nodes/Edges**:
    - Use Markdown in 'description' for rich text (bold, lists).
    - Use 'direction' in edges to ensure visual balance (left/right/top/bottom).
    - Reuse existing node IDs from context if attaching to them.
    - Generate NEW unique IDs for new nodes.
    - If the map is empty, Option 1 should be "Start with Central Topic".
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        systemInstruction: "You are a helpful, collaborative AI that builds complex structures step-by-step.",
      },
    });

    const rawData = JSON.parse(response.text || "{}") as any;

    if (!rawData.options || !Array.isArray(rawData.options)) {
      throw new Error("Invalid AI response structure");
    }

    // 4. Transform raw AI data into App types
    const processedOptions: AIPlanOption[] = rawData.options.map((opt: any) => ({
      label: opt.label,
      reasoning: opt.reasoning || "",
      nodes: opt.nodes.map((n: any) => ({
        id: n.id,
        type: 'mindmap_node',
        label: n.label,
        position: { x: 0, y: 0 }, // Layout will fix
        width: 256,
        height: 100,
        handles: { top: 1, bottom: 1, left: 1, right: 1 },
        inputs: 0,
        outputs: 0,
        color: n.color || '#6366f1',
        data: { description: n.description || '' }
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
      question: rawData.question || "What would you like to do next?",
      options: processedOptions
    };

  } catch (error) {
    console.error("Gemini AI Error:", error);
    throw new Error("Failed to generate mind map. Please try again.");
  }
};