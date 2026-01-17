
import { GoogleGenAI, Type } from "@google/genai";
import { NodeData, EdgeData } from "../graph/types";
import { generateId } from "../../shared/utils/id-generator";

const TEXT_MODEL_NAME = "gemini-3-flash-preview";
const IMAGE_MODEL_NAME = "gemini-2.5-flash-image";

const LOCAL_STORAGE_KEY = 'gemini_api_key';

// --- ERROR HANDLING ---

export class GeminiBillingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeminiBillingError';
  }
}

export class GeminiAPIError extends Error {
  public originalError: any;

  constructor(message: string, originalError?: any) {
    super(message);
    this.name = 'GeminiAPIError';
    this.originalError = originalError;
  }
}

/**
 * Detecta se o erro é relacionado a billing/quota da API do Gemini
 */
export const isBillingError = (error: any): boolean => {
  if (!error) return false;

  const errorString = String(error.message || error).toLowerCase();
  const billingKeywords = [
    'billing',
    'quota',
    'resource_exhausted',
    'rate limit',
    'exceeded',
    '429',
    'payment',
    'insufficient',
    'limit exceeded',
    'free tier',
    'api key not valid',
    'invalid api key',
    'permission denied',
    'billing account',
    'billing enabled'
  ];

  return billingKeywords.some(keyword => errorString.includes(keyword));
};

/**
 * Processa erros da API Gemini e lança erro apropriado
 */
export const handleGeminiError = (error: any): never => {
  if (isBillingError(error)) {
    throw new GeminiBillingError(
      'Parece que sua API Key do Gemini está com problemas de billing ou quota!'
    );
  }
  throw new GeminiAPIError('Erro na API do Gemini', error);
};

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

// --- KEY MANAGEMENT ---

export const getStoredKey = (): string | null => {
  return localStorage.getItem(LOCAL_STORAGE_KEY);
};

export const saveKey = (key: string) => {
  localStorage.setItem(LOCAL_STORAGE_KEY, key);
};

export const removeKey = () => {
  localStorage.removeItem(LOCAL_STORAGE_KEY);
};

export const hasAPIKey = (): boolean => {
  return !!getStoredKey();
};

const getAIClient = (): GoogleGenAI | null => {
  const key = getStoredKey();
  if (!key) return null;
  return new GoogleGenAI({ apiKey: key });
};

// --- SCIENTIFIC KNOWLEDGE BASE ---
const EXPERT_KNOWLEDGE = `
**COGNITIVE SCIENCE & VISUALIZATION PROTOCOLS**:

1. **Dual Coding Theory (Paivio)**: 
   - Combine verbal labels with distinct visual shapes AND IMAGES to double retention pathways.
   - **Visual Anchor Strategy**: Only ~20% of nodes should have images to avoid clutter (Extrinsic Load). Use images for:
     - Root Topics (Central Idea).
     - Category Headers.
     - Concrete, memorable examples.

2. **Cognitive Load Theory (Sweller)**:
   - **Chunking**: Never exceed 5-7 items per parent node.
   - **Hierarchy**: General concepts at top/center.

3. **Gestalt Principles**:
   - **Similarity**: Use consistent 'color' and 'shape' for semantic branches.
   - **Uniformity**: All generated images must follow a SINGLE consistent art style (defined by you).

4. **Structural Architectures**:
   - **Radial (Buzan)**: Best for NEW maps. Central Root + 3-5 distinct Primary Branches.
   - **Hierarchical (Novak)**: Best for DEEPENING a specific topic.

5. **Rich Text Protocol**: 
   - The 'description' field renders **Markdown**.
   - ALWAYS use **bold** for keywords.
   - Use \`code style\` for technical terms or numbers.
   - Use lists (- or 1.) for enumeration.
   - Use > Blockquotes for definitions.
`;

const JSON_INTERFACE = `
\`\`\`typescript
interface MindMapResponse {
  question: string; // Scientific explanation of structure
  visualTheme: string; // Art style description
  options: [{
    label: string; // Action name
    reasoning: string;
    nodes: Array<{
      id: string; // Use existing if attaching, or NEW unique string
      label: string;
      description: string; // RICH MARKDOWN REQUIRED (Bold keywords, lists, etc)
      color: string; // Hex code
      shape: 'standard' | 'pill' | 'square' | 'soft' | 'message' | 'window' | 'leaf_r' | 'leaf_l' | 'tech' | 'bracket';
      imagePrompt?: string; // Optional: Describe physical object for image generation
    }>;
    edges: Array<{
      source: string; // Node ID
      target: string; // Node ID
      direction: "left" | "right" | "top" | "bottom";
    }>;
  }];
}
\`\`\`
`;

/**
 * Constructs the prompt for generating a node description.
 */
export const constructDescriptionPrompt = (
  nodeLabel: string,
  context: string,
  language: string = 'en'
): string => {
  return `
    You are an Expert Technical Writer creating content for a Rich-Text Card UI.
    
    **TASK**: Write a concise, Markdown-formatted description for a Mind Map node labeled: "${nodeLabel}".
    **CONTEXT**: ${context}
    **LANGUAGE**: Write strictly in ${language.toUpperCase()}.
    
    **VISUAL FORMATTING RULES**:
    1. **Keywords**: Highlights key concepts using **bold text**.
    2. **Structure**: Use bullet points (-) for readability.
    3. **Technical**: Use \`inline code\` for shortcuts, formulas, or technical terms.
    4. **Emphasis**: Use > Blockquotes for summaries or definitions.
    5. **Headers**: You may use ### Headers for sections if needed.
    
    **CONSTRAINT**: 
    - Keep it under 100 words. 
    - Make it visually scannable.
    - Return ONLY the raw markdown string. No JSON.
  `;
};

export const constructMindMapPrompt = (
  userGoal: string,
  currentNodes: NodeData[] = [],
  language: string = 'en'
): string => {
  const isNewMap = currentNodes.length <= 1;
  const simpleNodes = currentNodes.map(n => ({ id: n.id, label: n.label, type: n.type }));
  const contextString = isNewMap 
    ? "CONTEXT: STARTING A NEW PROJECT. Canvas is effectively empty." 
    : `CONTEXT: EXPANDING EXISTING MAP. Current Nodes: ${JSON.stringify(simpleNodes)}.`;

  return `
    You are an **Expert Knowledge Architect**.
    
    ${EXPERT_KNOWLEDGE}

    **TARGET LANGUAGE**: ${language.toUpperCase()}
    
    **CURRENT STATE**: ${contextString}
    **USER GOAL**: "${userGoal}"

    **INSTRUCTIONS**:
    1. **Design** the optimal structure based on Cognitive Science.
    2. **Language**: OUTPUT ALL CONTENT (Labels, Descriptions, Reasoning) STRICTLY IN ${language.toUpperCase()}.
    3. **Define a Visual Theme** ('visualTheme') based on the topic.
    4. **Select Images**: For the Central Topic and 2-3 main pillars, provide a simple 'imagePrompt'.
    5. **Structure**: Return a SINGLE JSON object matching this TypeScript Interface exactly:
    ${JSON_INTERFACE}
    
    **CRITICAL**: 
    - **Descriptions MUST use Markdown**: Bold important words, use lists, and code blocks where appropriate.
    - Generate NEW unique IDs (e.g. 'n_${Date.now()}_1') for new nodes.
    - Connect every new node.
    - RETURN ONLY JSON. NO CONVERSATIONAL TEXT.
  `;
};

/**
 * Robust JSON Extractor using Stack Balancing.
 * Ignores text before/after the JSON object.
 */
export const parseGeneratedJSON = (text: string): any => {
  // 1. Try to find code block first
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  const textToParse = codeBlockMatch ? codeBlockMatch[1] : text;

  try {
    // 2. Fast path
    return JSON.parse(textToParse);
  } catch (e) {
    // 3. Robust Stack Parser
    let startIndex = -1;
    let braceCount = 0;
    let foundStart = false;

    for (let i = 0; i < textToParse.length; i++) {
        const char = textToParse[i];
        
        if (char === '{') {
            if (!foundStart) {
                startIndex = i;
                foundStart = true;
            }
            braceCount++;
        } else if (char === '}') {
            braceCount--;
            // If balanced and we started, we found the object
            if (braceCount === 0 && foundStart) {
                const jsonCandidate = textToParse.substring(startIndex, i + 1);
                try {
                    return JSON.parse(jsonCandidate);
                } catch (parseError) {
                    // Continue searching if this one failed (e.g. nested braces inside string edge case, though rare with simple counter)
                    // Reset for next attempt if this wasn't it
                    foundStart = false; 
                    startIndex = -1;
                    braceCount = 0;
                }
            }
        }
    }
    
    throw new Error("No valid JSON object found in response.");
  }
};

const generateIconicImage = async (prompt: string, style: string): Promise<string | undefined> => {
  const ai = getAIClient();
  if (!ai) return undefined;
  
  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL_NAME,
      contents: `Create a simple, low-detail illustration. 
      Style: ${style}.
      Subject: ${prompt}. 
      Background: Solid White or Transparent. 
      Keep it iconic and clear at small sizes.`,
      config: { temperature: 0 },
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    return undefined;
  } catch (error) {
    console.warn("Failed to generate image for node:", prompt, error);
    return undefined;
  }
};

export const generateNodeDescription = async (
  label: string, 
  context: string,
  language: string = 'en'
): Promise<string> => {
  const ai = getAIClient();
  if (!ai) throw new Error("No API Key");
  
  const response = await ai.models.generateContent({
    model: TEXT_MODEL_NAME,
    contents: constructDescriptionPrompt(label, context, language),
  });
  
  return response.text || "";
};

export const generateMindMapStructure = async (
  prompt: string,
  currentNodes: NodeData[] = [],
  currentEdges: EdgeData[] = [],
  language: string = 'en'
): Promise<AIInteractiveResponse> => {
  
  const ai = getAIClient();
  if (!ai) throw new Error("No API Key");

  const fullPrompt = constructMindMapPrompt(prompt, currentNodes, language);

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      visualTheme: { type: Type.STRING },
      options: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            label: { type: Type.STRING },
            reasoning: { type: Type.STRING },
            nodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                  description: { type: Type.STRING },
                  color: { type: Type.STRING },
                  shape: { type: Type.STRING, enum: ['standard', 'pill', 'square', 'soft', 'message', 'window', 'leaf_r', 'leaf_l', 'tech', 'bracket'] },
                  imagePrompt: { type: Type.STRING }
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
    required: ["question", "options", "visualTheme"]
  };

  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL_NAME,
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const rawData = parseGeneratedJSON(response.text || "{}");

    if (!rawData.options || !Array.isArray(rawData.options)) {
      throw new Error("Invalid AI response structure");
    }

    const visualTheme = rawData.visualTheme || "Minimalist Vector Icon, Flat Design";
    const selectedOption = rawData.options[0];

    const hydratedNodes = await Promise.all(selectedOption.nodes.map(async (n: any) => {
        let imageUrl: string | undefined = undefined;
        if (n.imagePrompt) {
            imageUrl = await generateIconicImage(n.imagePrompt, visualTheme);
        }
        return {
            id: n.id,
            type: 'mindmap_node',
            label: n.label,
            position: { x: 0, y: 0 },
            width: 256,
            height: 100,
            handles: { top: 1, bottom: 1, left: 1, right: 1 },
            inputs: 0, outputs: 0,
            color: n.color || '#6366f1',
            data: { 
                description: n.description || '',
                shape: n.shape || 'standard',
                imageUrl: imageUrl 
            }
        };
    }));

    const processedOptions: AIPlanOption[] = [{
      label: selectedOption.label,
      reasoning: selectedOption.reasoning,
      nodes: hydratedNodes,
      edges: selectedOption.edges.map((e: any) => {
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
    }];

    return {
      question: rawData.question,
      options: processedOptions,
      isFinal: true
    };

  } catch (error) {
    console.error("Gemini AI Error:", error);
    handleGeminiError(error);
  }
};
