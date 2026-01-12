import { GoogleGenAI, Type } from "@google/genai";
import { NodeData, EdgeData } from "../graph/types";
import { generateId } from "../../shared/utils/id-generator";

// Initialize Gemini Client
// API Key must be provided via environment variable
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = "gemini-3-flash-preview";

interface AIResponse {
  nodes: { id: string; label: string }[];
  edges: { source: string; target: string }[];
}

/**
 * Generates a Mind Map structure based on a user prompt and existing context.
 */
export const generateMindMapStructure = async (
  prompt: string,
  currentNodes: NodeData[] = [],
  currentEdges: EdgeData[] = []
): Promise<{ nodes: NodeData[]; edges: EdgeData[] }> => {
  
  // 1. Prepare Context
  // We simplify the context to save tokens, sending only IDs and Labels
  const simpleNodes = currentNodes.map(n => ({ id: n.id, label: n.label }));
  const simpleEdges = currentEdges.map(e => ({ source: e.source, target: e.target }));
  
  const contextString = simpleNodes.length > 0 
    ? `EXISTING CONTEXT: ${JSON.stringify({ nodes: simpleNodes, edges: simpleEdges })}. You must extend this or modify it slightly.` 
    : "CONTEXT: New Empty Map.";

  // 2. Define Schema
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      nodes: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING, description: "Unique short ID (e.g., 'node_1')" },
            label: { type: Type.STRING, description: "Concise topic label" }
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
            target: { type: Type.STRING }
          },
          required: ["source", "target"]
        }
      }
    },
    required: ["nodes", "edges"]
  };

  // 3. Prompt
  const fullPrompt = `
    You are an expert Mind Map Architect. 
    Task: Create or update a node-based mind map based on the user's request.
    
    User Request: "${prompt}"
    
    ${contextString}

    Rules:
    1. Return a list of nodes and edges.
    2. If context exists, try to connect new ideas to existing node IDs where logical.
    3. Keep labels concise (1-5 words).
    4. Create a hierarchical structure (Central Topic -> Main Branches -> Sub-branches).
    5. Do not worry about positioning (x, y), the app handles layout.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        systemInstruction: "You are a creative assistant that structures thoughts into mind maps.",
      },
    });

    const rawData = JSON.parse(response.text || "{}") as AIResponse;

    if (!rawData.nodes || !rawData.edges) {
      throw new Error("Invalid AI response structure");
    }

    // 4. Transform to App Type (NodeData/EdgeData)
    // We assign default types and styles
    const newNodes: NodeData[] = rawData.nodes.map(n => ({
      id: n.id,
      type: 'mindmap_node',
      label: n.label,
      position: { x: 0, y: 0 }, // Layout algorithm will fix this
      width: 256,
      height: 100,
      handles: { top: 1, bottom: 1, left: 1, right: 1 },
      inputs: 0,
      outputs: 0,
      color: '#6366f1' // Default Indigo for AI nodes
    }));

    const newEdges: EdgeData[] = rawData.edges.map(e => ({
      id: generateId(),
      source: e.source,
      target: e.target,
      sourceHandle: 0,
      targetHandle: 0,
      sourceHandleSide: 'right', // Defaults, will be fixed by layout or rendering
      targetHandleSide: 'left'
    }));

    return { nodes: newNodes, edges: newEdges };

  } catch (error) {
    console.error("Gemini AI Error:", error);
    throw new Error("Failed to generate mind map. Please try again.");
  }
};