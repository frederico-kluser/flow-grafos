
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

export interface AIModification {
  nodeId: string;
  color?: string;
  shape?: string;
  label?: string;
}

export interface AIModificationResponse {
  reasoning: string;
  modifications: AIModification[];
}

export interface AIInteractiveResponse {
  question: string;
  options: AIPlanOption[];
  isFinal?: boolean;
  isModification?: boolean;
  modifications?: AIModification[];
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

// --- MODIFICATION DETECTION ---

/**
 * Detects if the prompt is asking to modify existing nodes (colors, shapes, labels)
 * rather than creating new content.
 */
export const isModificationCommand = (prompt: string): boolean => {
  const lowerPrompt = prompt.toLowerCase();

  // Keywords indicating modification intent
  const modificationKeywords = [
    // Color related (PT-BR)
    'mude a cor', 'mudar a cor', 'troque a cor', 'trocar a cor',
    'altere a cor', 'alterar a cor', 'cor para', 'cores para',
    'deixe', 'pinte', 'pintar', 'colorir', 'recolorir',
    // Color related (EN)
    'change color', 'change the color', 'set color', 'make it',
    'turn', 'paint', 'recolor', 'color to', 'colors to',
    // Style related (PT-BR)
    'mude o estilo', 'mudar o estilo', 'troque o formato',
    'altere a forma', 'formato para',
    // Style related (EN)
    'change shape', 'change the shape', 'set shape', 'shape to',
    // General modification (PT-BR)
    'modifique', 'modificar', 'atualize', 'atualizar',
    // General modification (EN)
    'modify', 'update', 'edit'
  ];

  // Check for modification keywords
  const hasModificationKeyword = modificationKeywords.some(keyword =>
    lowerPrompt.includes(keyword)
  );

  // Color names (PT-BR and EN)
  const colorNames = [
    // PT-BR
    'azul', 'vermelho', 'verde', 'amarelo', 'roxo', 'rosa', 'laranja',
    'ciano', 'magenta', 'preto', 'branco', 'cinza', 'violeta',
    // EN
    'blue', 'red', 'green', 'yellow', 'purple', 'pink', 'orange',
    'cyan', 'magenta', 'black', 'white', 'gray', 'grey', 'violet'
  ];

  const mentionsColor = colorNames.some(color =>
    lowerPrompt.includes(color)
  );

  // If mentions a color with context suggesting change
  const changeIndicators = ['para', 'to', 'em', 'de', 'todos', 'all', 'cards', 'nodes', 'nós'];
  const hasChangeIndicator = changeIndicators.some(indicator =>
    lowerPrompt.includes(indicator)
  );

  return hasModificationKeyword || (mentionsColor && hasChangeIndicator);
};

/**
 * Maps color names to hex values
 */
const COLOR_NAME_TO_HEX: Record<string, string> = {
  // PT-BR
  'azul': '#3B82F6',
  'vermelho': '#ff5555',
  'verde': '#50fa7b',
  'amarelo': '#f1fa8c',
  'roxo': '#bd93f9',
  'rosa': '#ff79c6',
  'laranja': '#ffb86c',
  'ciano': '#8be9fd',
  'magenta': '#D946EF',
  'preto': '#282a36',
  'branco': '#f8f8f2',
  'cinza': '#6272a4',
  'violeta': '#bd93f9',
  // EN
  'blue': '#3B82F6',
  'red': '#ff5555',
  'green': '#50fa7b',
  'yellow': '#f1fa8c',
  'purple': '#bd93f9',
  'pink': '#ff79c6',
  'orange': '#ffb86c',
  'cyan': '#8be9fd',
  // 'magenta' already defined in PT-BR section above
  'black': '#282a36',
  'white': '#f8f8f2',
  'gray': '#6272a4',
  'grey': '#6272a4',
  'violet': '#bd93f9',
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

/**
 * Constructs the prompt for modifying existing nodes.
 */
const constructModificationPrompt = (
  userRequest: string,
  currentNodes: NodeData[],
  language: string = 'en'
): string => {
  const nodesWithColors = currentNodes.map(n => ({
    id: n.id,
    label: n.label,
    currentColor: n.color || '#6366f1',
    currentShape: n.data?.shape || 'standard'
  }));

  return `
    You are an **Expert Visual Designer** helping modify a mind map.

    **TARGET LANGUAGE**: ${language.toUpperCase()}

    **CURRENT NODES**:
    ${JSON.stringify(nodesWithColors, null, 2)}

    **USER REQUEST**: "${userRequest}"

    **AVAILABLE COLORS** (use hex codes):
    - Purple: #bd93f9
    - Pink: #ff79c6
    - Cyan: #8be9fd
    - Green: #50fa7b
    - Orange: #ffb86c
    - Red: #ff5555
    - Yellow: #f1fa8c
    - Blue: #3B82F6
    - Gray: #6272a4
    - Dark Gray: #44475a
    - Fuchsia: #D946EF

    **AVAILABLE SHAPES**: standard, pill, square, soft, message, window, leaf_r, leaf_l, tech, bracket

    **INSTRUCTIONS**:
    1. Interpret the user's modification request
    2. Apply changes to ALL relevant nodes (if user says "all nodes/cards", modify all)
    3. If user specifies a color name, map it to the closest available hex color
    4. Return modifications for each node that should be changed

    **RESPONSE FORMAT** (JSON only):
    {
      "reasoning": "Brief explanation of what changes were made",
      "modifications": [
        {
          "nodeId": "node_id_here",
          "color": "#hex_color",  // Only include if color should change
          "shape": "shape_name"   // Only include if shape should change
        }
      ]
    }

    **CRITICAL**:
    - Include ALL nodes that should be modified
    - Use exact node IDs from CURRENT NODES
    - RETURN ONLY JSON. NO CONVERSATIONAL TEXT.
  `;
};

/**
 * Generates modifications for existing nodes based on user request.
 */
export const generateNodeModifications = async (
  prompt: string,
  currentNodes: NodeData[],
  language: string = 'en'
): Promise<AIModificationResponse> => {
  const ai = getAIClient();
  if (!ai) throw new Error("No API Key");

  // Quick local parsing for simple color commands
  const simpleColorMatch = parseSimpleColorCommand(prompt);
  if (simpleColorMatch) {
    // Apply to all nodes
    return {
      reasoning: `Cor alterada para ${simpleColorMatch} em todos os nodes`,
      modifications: currentNodes.map(n => ({
        nodeId: n.id,
        color: simpleColorMatch
      }))
    };
  }

  const fullPrompt = constructModificationPrompt(prompt, currentNodes, language);

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      reasoning: { type: Type.STRING },
      modifications: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            nodeId: { type: Type.STRING },
            color: { type: Type.STRING },
            shape: { type: Type.STRING, enum: ['standard', 'pill', 'square', 'soft', 'message', 'window', 'leaf_r', 'leaf_l', 'tech', 'bracket'] }
          },
          required: ["nodeId"]
        }
      }
    },
    required: ["reasoning", "modifications"]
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

    return {
      reasoning: rawData.reasoning || '',
      modifications: rawData.modifications || []
    };
  } catch (error) {
    console.error("Gemini Modification Error:", error);
    handleGeminiError(error);
  }
};

/**
 * Parses simple color commands without needing AI
 * e.g., "mude a cor para azul" or "change color to blue"
 */
const parseSimpleColorCommand = (prompt: string): string | null => {
  const lowerPrompt = prompt.toLowerCase();

  for (const [colorName, hexValue] of Object.entries(COLOR_NAME_TO_HEX)) {
    if (lowerPrompt.includes(colorName)) {
      // Check if it's a simple "change to X" pattern
      const changePatterns = [
        `para ${colorName}`,
        `to ${colorName}`,
        `em ${colorName}`,
        `de ${colorName}`,
        colorName
      ];

      if (changePatterns.some(pattern => lowerPrompt.includes(pattern))) {
        return hexValue;
      }
    }
  }

  // Check for hex color directly
  const hexMatch = prompt.match(/#[0-9A-Fa-f]{6}/);
  if (hexMatch) {
    return hexMatch[0];
  }

  return null;
};
