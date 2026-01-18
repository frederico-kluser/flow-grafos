# Guia Definitivo do Formato JSON do FlowGraph

> **Versão do Documento:** 1.0.0
> **Compatível com:** FlowGraph v1.0.0
> **Última Atualização:** Janeiro 2026

Este guia documenta completamente o formato JSON utilizado pelo FlowGraph para salvar e carregar mapas mentais. Com ele, você pode criar, editar e manipular mapas mentais diretamente via JSON, sem usar a interface gráfica.

---

## Sumário

1. [Visão Geral](#1-visão-geral)
2. [Schema Completo](#2-schema-completo)
3. [Referência de Campos](#3-referência-de-campos)
4. [Exemplos Práticos](#4-exemplos-práticos)
5. [Receitas Comuns](#5-receitas-comuns)
6. [Validação](#6-validação)
7. [Dicas de Edição](#7-dicas-de-edição)
8. [Integração com IA (Gemini)](#8-integração-com-ia-gemini)
9. [Atalhos de Teclado](#9-atalhos-de-teclado)
10. [Algoritmos de Layout](#10-algoritmos-de-layout)
11. [Performance e Limites](#11-performance-e-limites)

---

## 1. Visão Geral

### O que é o formato FlowProject?

O FlowGraph salva mapas mentais em arquivos JSON com a estrutura `FlowProject`. Este formato contém:

- **Metadados** do projeto (nome, datas, versão)
- **Viewport** (posição da câmera e zoom)
- **Nodes** (os cartões/nós do mapa mental)
- **Edges** (as conexões entre nós)
- **Configurações** opcionais (cor de fundo)

### Versão Atual

```
version: "1.0.0"
```

### Modo de Operação

Atualmente, o FlowGraph opera exclusivamente no modo `mindmap`. Este campo é obrigatório.

---

## 2. Schema Completo

### Estrutura Hierárquica em TypeScript

```typescript
interface FlowProject {
  id: string;                    // ID único do projeto
  version: string;               // Versão do formato (ex: "1.0.0")
  metadata: {
    name: string;                // Nome do projeto
    createdAt: number;           // Timestamp de criação (ms desde epoch)
    lastModified: number;        // Timestamp da última modificação
  };
  mode: "mindmap";               // Modo do editor (único valor aceito)
  viewport: {
    x: number;                   // Posição X do viewport
    y: number;                   // Posição Y do viewport
    zoom: number;                // Nível de zoom (1 = 100%)
  };
  nodes: NodeData[];             // Array de nós
  edges: EdgeData[];             // Array de conexões
  config?: {                     // Configurações opcionais
    backgroundColor?: string | null;
  };
}

interface NodeData {
  id: string;                    // ID único do nó
  type: string;                  // Tipo do nó (use "mindmap_node")
  label: string;                 // Texto principal do nó
  position: {
    x: number;                   // Posição X no canvas
    y: number;                   // Posição Y no canvas
  };
  width: number;                 // Largura do nó em pixels
  height: number;                // Altura do nó em pixels
  inputs: number;                // Número de entradas (use 0)
  outputs: number;               // Número de saídas (use 0)
  handles?: {                    // Conectores por lado
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  };
  color?: string;                // Cor do cabeçalho (hex)
  data?: {
    description?: string;        // Descrição em Markdown
    imageUrl?: string;           // URL de imagem
    shape?: string;              // Forma do nó
    checklist?: ChecklistItem[]; // Lista de tarefas
    [key: string]: any;          // Campos customizados
  };
  status?: "idle" | "running" | "success" | "error";
  executionTime?: string;
  badges?: {
    count?: number;
    warning?: boolean;
    error?: boolean;
    errorMessage?: string;
  };
}

interface EdgeData {
  id: string;                    // ID único da conexão
  source: string;                // ID do nó de origem
  sourceHandle: number;          // Índice do conector de origem
  sourceHandleSide?: "top" | "bottom" | "left" | "right";
  target: string;                // ID do nó de destino
  targetHandle: number;          // Índice do conector de destino
  targetHandleSide?: "top" | "bottom" | "left" | "right";
  color?: string;                // Cor da linha (hex)
  collapsed?: boolean;           // Se true, oculta a subárvore
}

interface ChecklistItem {
  id: string;                    // ID único do item
  text: string;                  // Texto do item
  completed: boolean;            // Status de conclusão
}
```

---

## 3. Referência de Campos

### 3.1 FlowProject (Raiz)

| Campo | Tipo | Obrigatório | Descrição | Exemplo |
|-------|------|-------------|-----------|---------|
| `id` | string | Sim | Identificador único do projeto | `"x9js2k1"` |
| `version` | string | **Sim** | Versão do formato | `"1.0.0"` |
| `metadata` | object | Sim | Informações do projeto | Ver abaixo |
| `mode` | string | Sim | Modo do editor | `"mindmap"` |
| `viewport` | object | **Sim** | Estado da câmera | Ver abaixo |
| `nodes` | array | **Sim** | Lista de nós | `[]` |
| `edges` | array | **Sim** | Lista de conexões | `[]` |
| `config` | object | Não | Configurações extras | `{ "backgroundColor": "#1a1a2e" }` |

### 3.2 Metadata

| Campo | Tipo | Obrigatório | Descrição | Exemplo |
|-------|------|-------------|-----------|---------|
| `name` | string | Sim | Nome exibido do projeto | `"Meu Mapa Mental"` |
| `createdAt` | number | Sim | Timestamp Unix (ms) | `1705420800000` |
| `lastModified` | number | Sim | Timestamp Unix (ms) | `1705420800000` |

### 3.3 Viewport

| Campo | Tipo | Obrigatório | Descrição | Valores Típicos |
|-------|------|-------------|-----------|-----------------|
| `x` | number | **Sim** | Offset horizontal | `0` a `2000` |
| `y` | number | **Sim** | Offset vertical | `0` a `1000` |
| `zoom` | number | **Sim** | Nível de zoom | `0.1` a `3.0` (1 = 100%) |

### 3.4 NodeData (Nós)

| Campo | Tipo | Obrigatório | Descrição | Valores |
|-------|------|-------------|-----------|---------|
| `id` | string | **Sim** | ID único | Qualquer string única |
| `type` | string | **Sim** | Tipo do nó | `"mindmap_node"` |
| `label` | string | **Sim** | Texto do nó | Qualquer texto |
| `position.x` | number | **Sim** | Posição X | Qualquer número |
| `position.y` | number | **Sim** | Posição Y | Qualquer número |
| `width` | number | **Sim** | Largura | `100` a `500` (típico: `256`) |
| `height` | number | **Sim** | Altura | `50` a `300` (típico: `100`) |
| `inputs` | number | **Sim** | Entradas (legado) | `0` |
| `outputs` | number | **Sim** | Saídas (legado) | `0` |
| `handles` | object | Não | Conectores | `{ "top": 1, "bottom": 1, "left": 1, "right": 1 }` |
| `color` | string | Não | Cor hex | `"#6366f1"` |
| `data` | object | Não | Dados extras | Ver abaixo |
| `status` | string | Não | Estado do nó | `"idle"`, `"running"`, `"success"`, `"error"` |
| `badges` | object | Não | Indicadores visuais | Ver abaixo |

### 3.5 NodeData.data (Dados Extras)

| Campo | Tipo | Obrigatório | Descrição | Exemplo |
|-------|------|-------------|-----------|---------|
| `description` | string | Não | Descrição em Markdown | `"# Título\n\nConteúdo"` |
| `imageUrl` | string | Não | URL de imagem | `"https://example.com/img.png"` |
| `shape` | string | Não | Forma do nó | Ver tabela de formas |
| `checklist` | array | Não | Lista de tarefas | Ver estrutura ChecklistItem |

### 3.6 Formas de Nó Disponíveis (data.shape)

| ID | Nome | Descrição Visual |
|----|------|------------------|
| `standard` | Card | Bordas arredondadas padrão (default) |
| `square` | Sharp | Bordas retas/quadradas |
| `pill` | Pill | Completamente arredondado (pílula) |
| `soft` | Soft | Bordas muito arredondadas |
| `message` | Talk | Estilo balão de fala |
| `window` | Window | Topo arredondado, base reta |
| `leaf_r` | Leaf R | Formato de folha (direita) |
| `leaf_l` | Leaf L | Formato de folha (esquerda) |
| `tech` | Tech | Cantos diagonais opostos |
| `bracket` | Bracket | Bordas laterais grossas |

### 3.7 EdgeData (Conexões)

| Campo | Tipo | Obrigatório | Descrição | Valores |
|-------|------|-------------|-----------|---------|
| `id` | string | **Sim** | ID único | Qualquer string única |
| `source` | string | **Sim** | ID do nó origem | ID existente em `nodes` |
| `sourceHandle` | number | **Sim** | Índice do conector | `0` (geralmente) |
| `sourceHandleSide` | string | Não | Lado do conector | `"top"`, `"bottom"`, `"left"`, `"right"` |
| `target` | string | **Sim** | ID do nó destino | ID existente em `nodes` |
| `targetHandle` | number | **Sim** | Índice do conector | `0` (geralmente) |
| `targetHandleSide` | string | Não | Lado do conector | `"top"`, `"bottom"`, `"left"`, `"right"` |
| `color` | string | Não | Cor da linha (hex) | `"#6366f1"` |
| `collapsed` | boolean | Não | Ocultar subárvore | `true` ou `false` |

### 3.8 ChecklistItem

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `id` | string | **Sim** | ID único do item |
| `text` | string | **Sim** | Texto do item |
| `completed` | boolean | **Sim** | `true` se concluído |

### 3.9 Badges (Indicadores)

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `count` | number | Número exibido no badge |
| `warning` | boolean | Exibe indicador de alerta |
| `error` | boolean | Exibe indicador de erro |
| `errorMessage` | string | Mensagem de erro |

### 3.10 Cores Sugeridas (Paleta Padrão)

| Cor | Hex | Uso Sugerido |
|-----|-----|--------------|
| Indigo (default) | `#6366f1` | Nó padrão/raiz |
| Slate | `#64748b` | Nós secundários |
| Green | `#22c55e` | Sucesso/Positivo |
| Red | `#ef4444` | Erro/Urgente |
| Yellow | `#eab308` | Alerta/Atenção |
| Blue | `#3b82f6` | Informativo |
| Purple | `#a855f7` | Especial/Destaque |
| Pink | `#ec4899` | Criativo |
| Orange | `#f97316` | Importante |
| Cyan | `#06b6d4` | Técnico |

### 3.11 Paleta Dracula (Tema Padrão)

O FlowGraph usa o tema Dracula como paleta padrão. Estas são as cores oficiais:

| Nome | Hex | Uso |
|------|-----|-----|
| Purple (Primary) | `#bd93f9` | Destaque principal |
| Pink | `#ff79c6` | Conceitos criativos |
| Cyan | `#8be9fd` | Informações técnicas |
| Green | `#50fa7b` | Sucesso/Positivo |
| Orange | `#ffb86c` | Alertas/Importante |
| Red | `#ff5555` | Erros/Urgente |
| Yellow | `#f1fa8c` | Destaques/Atenção |
| Comment (Blue Gray) | `#6272a4` | Secundário/Neutro |
| Current Line | `#44475a` | Background escuro |
| Background | `#282a36` | Fundo muito escuro |
| Foreground | `#f8f8f2` | Texto claro |

### 3.12 Temas Disponíveis

O editor suporta múltiplos temas visuais. Cada tema define cores de fundo, acento e borda:

| ID do Tema | Nome | Fundo | Acento | Secundário |
|------------|------|-------|--------|------------|
| `flowgraph` | Flow Default | `#0f172a` | `#6366f1` | `#94a3b8` |
| `dracula` | Dracula | `#282a36` | `#ff79c6` | `#bd93f9` |
| `monokai` | Monokai | `#272822` | `#a6e22e` | `#f92672` |
| `nord` | Nord | `#2e3440` | `#88c0d0` | `#d8dee9` |
| `solarized` | Solarized | `#002b36` | `#b58900` | `#839496` |
| `gruvbox` | Gruvbox | `#282828` | `#fe8019` | `#ebdbb2` |
| `cyberpunk` | Cyberpunk | `#000000` | `#ff0055` | `#ffee00` |
| `light` | Light | `#f8fafc` | `#3b82f6` | `#0f172a` |

**Nota:** O tema afeta a interface, mas você pode definir `config.backgroundColor` no JSON para sobrescrever a cor de fundo do canvas.

### 3.13 Nomes de Cores para Comandos por Voz/IA

O FlowGraph suporta comandos de voz e IA em Português e Inglês. Use estes nomes de cores em prompts:

**Português:**

| Nome da Cor | Hex |
|-------------|-----|
| azul | `#3B82F6` |
| vermelho | `#ff5555` |
| verde | `#50fa7b` |
| amarelo | `#f1fa8c` |
| roxo | `#bd93f9` |
| rosa | `#ff79c6` |
| laranja | `#ffb86c` |
| ciano | `#8be9fd` |
| magenta | `#D946EF` |
| preto | `#282a36` |
| branco | `#f8f8f2` |
| cinza | `#6272a4` |
| violeta | `#bd93f9` |

**English:**

| Color Name | Hex |
|------------|-----|
| blue | `#3B82F6` |
| red | `#ff5555` |
| green | `#50fa7b` |
| yellow | `#f1fa8c` |
| purple | `#bd93f9` |
| pink | `#ff79c6` |
| orange | `#ffb86c` |
| cyan | `#8be9fd` |
| black | `#282a36` |
| white | `#f8f8f2` |
| gray/grey | `#6272a4` |
| violet | `#bd93f9` |

**Exemplos de comandos:**
```
PT: "mude a cor para azul"
PT: "pinte todos os cards de verde"
EN: "change color to blue"
EN: "make all nodes red"
```

---

## 4. Exemplos Práticos

### 4.1 JSON Mínimo Válido (1 nó)

O menor JSON válido que o FlowGraph aceita:

```json
{
  "id": "projeto1",
  "version": "1.0.0",
  "metadata": {
    "name": "Meu Primeiro Mapa",
    "createdAt": 1705420800000,
    "lastModified": 1705420800000
  },
  "mode": "mindmap",
  "viewport": {
    "x": 500,
    "y": 300,
    "zoom": 1
  },
  "nodes": [
    {
      "id": "node1",
      "type": "mindmap_node",
      "label": "Ideia Central",
      "position": { "x": 0, "y": 0 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#6366f1"
    }
  ],
  "edges": []
}
```

### 4.2 Mapa Simples (3 nós conectados)

```json
{
  "id": "mapa-simples",
  "version": "1.0.0",
  "metadata": {
    "name": "Planejamento de Projeto",
    "createdAt": 1705420800000,
    "lastModified": 1705420800000
  },
  "mode": "mindmap",
  "viewport": {
    "x": 600,
    "y": 400,
    "zoom": 1
  },
  "nodes": [
    {
      "id": "root",
      "type": "mindmap_node",
      "label": "Meu Projeto",
      "position": { "x": 0, "y": 0 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#6366f1",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 }
    },
    {
      "id": "fase1",
      "type": "mindmap_node",
      "label": "Fase 1: Pesquisa",
      "position": { "x": 350, "y": -80 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#3b82f6",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 }
    },
    {
      "id": "fase2",
      "type": "mindmap_node",
      "label": "Fase 2: Desenvolvimento",
      "position": { "x": 350, "y": 80 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#22c55e",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 }
    }
  ],
  "edges": [
    {
      "id": "edge1",
      "source": "root",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "fase1",
      "targetHandle": 0,
      "targetHandleSide": "left"
    },
    {
      "id": "edge2",
      "source": "root",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "fase2",
      "targetHandle": 0,
      "targetHandleSide": "left"
    }
  ]
}
```

### 4.3 Mapa Complexo (com estilos, checklists e descrições)

```json
{
  "id": "mapa-complexo",
  "version": "1.0.0",
  "metadata": {
    "name": "Roadmap de Estudos",
    "createdAt": 1705420800000,
    "lastModified": 1705420800000
  },
  "mode": "mindmap",
  "viewport": {
    "x": 700,
    "y": 450,
    "zoom": 0.9
  },
  "config": {
    "backgroundColor": "#1a1a2e"
  },
  "nodes": [
    {
      "id": "root",
      "type": "mindmap_node",
      "label": "Aprender Programação",
      "position": { "x": 0, "y": 0 },
      "width": 280,
      "height": 120,
      "inputs": 0,
      "outputs": 0,
      "color": "#6366f1",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 },
      "data": {
        "shape": "pill",
        "description": "# Meta Principal\n\nDominar programação em **6 meses**.\n\n## Recursos\n- Cursos online\n- Livros\n- Projetos práticos"
      }
    },
    {
      "id": "frontend",
      "type": "mindmap_node",
      "label": "Frontend",
      "position": { "x": 400, "y": -150 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#3b82f6",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 },
      "data": {
        "shape": "tech",
        "checklist": [
          { "id": "ck1", "text": "HTML/CSS", "completed": true },
          { "id": "ck2", "text": "JavaScript", "completed": true },
          { "id": "ck3", "text": "React", "completed": false },
          { "id": "ck4", "text": "TypeScript", "completed": false }
        ]
      },
      "badges": {
        "count": 4
      }
    },
    {
      "id": "backend",
      "type": "mindmap_node",
      "label": "Backend",
      "position": { "x": 400, "y": 0 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#22c55e",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 },
      "data": {
        "shape": "leaf_r",
        "description": "APIs REST, bancos de dados e autenticação."
      }
    },
    {
      "id": "devops",
      "type": "mindmap_node",
      "label": "DevOps",
      "position": { "x": 400, "y": 150 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#f97316",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 },
      "data": {
        "shape": "window"
      },
      "status": "idle"
    },
    {
      "id": "react",
      "type": "mindmap_node",
      "label": "React Avançado",
      "position": { "x": 750, "y": -200 },
      "width": 220,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#06b6d4",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 },
      "data": {
        "shape": "message",
        "description": "Hooks, Context, Redux"
      }
    },
    {
      "id": "nodejs",
      "type": "mindmap_node",
      "label": "Node.js",
      "position": { "x": 750, "y": -50 },
      "width": 220,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#22c55e",
      "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 },
      "data": {
        "shape": "standard"
      }
    }
  ],
  "edges": [
    {
      "id": "e1",
      "source": "root",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "frontend",
      "targetHandle": 0,
      "targetHandleSide": "left"
    },
    {
      "id": "e2",
      "source": "root",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "backend",
      "targetHandle": 0,
      "targetHandleSide": "left"
    },
    {
      "id": "e3",
      "source": "root",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "devops",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "collapsed": true
    },
    {
      "id": "e4",
      "source": "frontend",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "react",
      "targetHandle": 0,
      "targetHandleSide": "left"
    },
    {
      "id": "e5",
      "source": "backend",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "nodejs",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#22c55e"
    }
  ]
}
```

---

## 5. Receitas Comuns

### 5.1 Como Adicionar um Novo Nó

1. Crie um objeto no array `nodes` com os campos obrigatórios:

```json
{
  "id": "novo-no",
  "type": "mindmap_node",
  "label": "Meu Novo Nó",
  "position": { "x": 300, "y": 200 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0
}
```

2. Adicione campos opcionais conforme necessário:

```json
{
  "id": "novo-no",
  "type": "mindmap_node",
  "label": "Meu Novo Nó",
  "position": { "x": 300, "y": 200 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0,
  "color": "#a855f7",
  "handles": { "top": 1, "bottom": 1, "left": 1, "right": 1 },
  "data": {
    "shape": "pill",
    "description": "Descrição do nó em **Markdown**"
  }
}
```

### 5.2 Como Conectar Dois Nós

Para conectar o nó `"origem"` ao nó `"destino"`:

```json
{
  "id": "conexao-unica",
  "source": "origem",
  "sourceHandle": 0,
  "sourceHandleSide": "right",
  "target": "destino",
  "targetHandle": 0,
  "targetHandleSide": "left"
}
```

**Dicas de direção:**
- Conexão da direita para esquerda (horizontal): `sourceHandleSide: "right"`, `targetHandleSide: "left"`
- Conexão de cima para baixo (vertical): `sourceHandleSide: "bottom"`, `targetHandleSide: "top"`

### 5.3 Como Mudar Cores e Estilos

**Mudar cor do nó:**
```json
{
  "color": "#ef4444"
}
```

**Mudar forma do nó:**
```json
{
  "data": {
    "shape": "pill"
  }
}
```

**Mudar cor da conexão:**
```json
{
  "color": "#22c55e"
}
```

**Mudar cor de fundo do canvas:**
```json
{
  "config": {
    "backgroundColor": "#1a1a2e"
  }
}
```

### 5.4 Como Criar Hierarquias (Pai-Filho)

Para criar uma estrutura hierárquica:

1. **Crie o nó pai (raiz):**
```json
{
  "id": "pai",
  "type": "mindmap_node",
  "label": "Nó Pai",
  "position": { "x": 0, "y": 0 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0,
  "color": "#6366f1"
}
```

2. **Crie os nós filhos:**
```json
{
  "id": "filho1",
  "type": "mindmap_node",
  "label": "Primeiro Filho",
  "position": { "x": 350, "y": -60 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0,
  "color": "#3b82f6"
},
{
  "id": "filho2",
  "type": "mindmap_node",
  "label": "Segundo Filho",
  "position": { "x": 350, "y": 60 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0,
  "color": "#3b82f6"
}
```

3. **Conecte pai aos filhos:**
```json
{
  "id": "e-pai-filho1",
  "source": "pai",
  "sourceHandle": 0,
  "sourceHandleSide": "right",
  "target": "filho1",
  "targetHandle": 0,
  "targetHandleSide": "left"
},
{
  "id": "e-pai-filho2",
  "source": "pai",
  "sourceHandle": 0,
  "sourceHandleSide": "right",
  "target": "filho2",
  "targetHandle": 0,
  "targetHandleSide": "left"
}
```

### 5.5 Como Adicionar Checklists a um Nó

```json
{
  "id": "tarefas",
  "type": "mindmap_node",
  "label": "Lista de Tarefas",
  "position": { "x": 0, "y": 0 },
  "width": 256,
  "height": 150,
  "inputs": 0,
  "outputs": 0,
  "color": "#22c55e",
  "data": {
    "checklist": [
      { "id": "t1", "text": "Primeira tarefa", "completed": true },
      { "id": "t2", "text": "Segunda tarefa", "completed": false },
      { "id": "t3", "text": "Terceira tarefa", "completed": false }
    ]
  },
  "badges": {
    "count": 3
  }
}
```

**Importante:** Cada item da checklist precisa de um `id` único.

### 5.6 Como Colapsar/Expandir Subárvores

Para ocultar todos os descendentes de uma conexão, defina `collapsed: true`:

```json
{
  "id": "conexao-colapsada",
  "source": "pai",
  "sourceHandle": 0,
  "target": "filho",
  "targetHandle": 0,
  "collapsed": true
}
```

Quando `collapsed` é `true`, o nó de destino e todos os seus descendentes ficam ocultos na visualização.

### 5.7 Como Adicionar Descrições em Markdown

```json
{
  "data": {
    "description": "# Título Principal\n\n## Subtítulo\n\nTexto normal com **negrito** e *itálico*.\n\n- Item 1\n- Item 2\n- Item 3\n\n```javascript\nconst code = 'exemplo';\n```"
  }
}
```

O FlowGraph suporta GFM (GitHub Flavored Markdown).

### 5.8 Como Gerar IDs Únicos

O FlowGraph usa IDs alfanuméricos aleatórios. Em JavaScript:

```javascript
const generateId = () => Math.random().toString(36).substr(2, 9);
// Resultado: "x9js2k1a"
```

Ou use qualquer método que garanta unicidade (UUID, nanoid, etc.).

---

## 6. Validação

### 6.1 Campos Obrigatórios na Raiz

A validação do FlowGraph exige:

| Campo | Validação |
|-------|-----------|
| `version` | Deve existir |
| `viewport` | Deve existir com `x`, `y` e `zoom` como números |
| `nodes` | Deve ser um array |
| `edges` | Deve ser um array |

### 6.2 Erros Comuns e Soluções

| Erro | Causa | Solução |
|------|-------|---------|
| `"File content is not a valid JSON object."` | JSON malformado | Valide a sintaxe JSON |
| `"Missing required property: 'nodes'"` | Campo ausente | Adicione o campo obrigatório |
| `"'nodes' must be an array."` | Tipo incorreto | Use `[]` mesmo se vazio |
| `"'viewport' must contain x, y, and zoom as numbers."` | Valores inválidos | Use números, não strings |

### 6.3 Warnings (Não Quebram, Mas Afetam)

| Situação | Comportamento |
|----------|---------------|
| `edge.source` não existe em `nodes` | Conexão não é renderizada |
| `edge.target` não existe em `nodes` | Conexão não é renderizada |
| `data.shape` inválido | Usa forma padrão (`standard`) |
| `color` com formato inválido | Pode não renderizar corretamente |
| Nós com mesmo `id` | Comportamento imprevisível |
| Conexões com mesmo `id` | Comportamento imprevisível |

### 6.4 Validação Manual (Checklist)

Antes de importar um JSON, verifique:

- [ ] JSON é sintaticamente válido
- [ ] Possui `version`, `viewport`, `nodes` e `edges`
- [ ] `viewport` tem `x`, `y` e `zoom` numéricos
- [ ] Todos os `nodes` têm `id`, `type`, `label`, `position`, `width`, `height`
- [ ] Todos os `edges` têm `id`, `source`, `target`, `sourceHandle`, `targetHandle`
- [ ] IDs de nós são únicos
- [ ] IDs de conexões são únicos
- [ ] `source` e `target` das edges referenciam IDs existentes em `nodes`

---

## 7. Dicas de Edição

### 7.1 Ferramentas Recomendadas

| Ferramenta | Vantagem |
|------------|----------|
| **VS Code** | Autocomplete com JSON Schema, formatação, validação |
| **JSONLint** | Validação online rápida |
| **jq** | Manipulação via linha de comando |

### 7.2 Configurar VS Code para Autocomplete

1. Coloque o arquivo `flowgraph.schema.json` no projeto
2. Adicione ao seu JSON:
```json
{
  "$schema": "./flowgraph.schema.json",
  ...
}
```

Ou configure no `settings.json` do VS Code:
```json
{
  "json.schemas": [
    {
      "fileMatch": ["*.flowgraph.json"],
      "url": "./docs/flowgraph.schema.json"
    }
  ]
}
```

### 7.3 Posicionamento de Nós

**Convenções de layout:**

- **Horizontal (Mapa Mental Clássico):**
  - Nó raiz: `x: 0, y: 0`
  - Filhos à direita: `x: +350`
  - Espaçamento vertical entre irmãos: `y: ±120`

- **Vertical (Organograma):**
  - Nó raiz: `x: 0, y: 0`
  - Filhos abaixo: `y: +150`
  - Espaçamento horizontal entre irmãos: `x: ±280`

**Grid recomendado:**
- O FlowGraph usa grid de 20px
- Para alinhamento perfeito, use posições múltiplas de 20

### 7.4 Tamanhos Recomendados

| Conteúdo | Width | Height |
|----------|-------|--------|
| Texto curto (1 linha) | 200-256 | 80-100 |
| Texto médio (2-3 linhas) | 256-300 | 100-150 |
| Com checklist | 256-320 | 150-250 |
| Com descrição longa | 280-400 | 200-350 |

### 7.5 Backup e Versionamento

- Exporte regularmente via interface ou copie o JSON
- Use Git para versionar seus mapas mentais
- Nomeie arquivos com data: `projeto_2026-01-15.json`

### 7.6 Debug de Problemas

**Mapa não carrega:**
1. Valide o JSON em jsonlint.com
2. Verifique os campos obrigatórios
3. Confira se `viewport.zoom` > 0

**Nós não aparecem:**
1. Verifique se `position` está dentro da área visível
2. Ajuste `viewport` para centrar nos nós
3. Confira se `width` e `height` são > 0

**Conexões não aparecem:**
1. Verifique se `source` e `target` existem em `nodes`
2. Confira se a conexão não está com `collapsed: true` em algum ancestral

---

## 8. Integração com IA (Gemini)

O FlowGraph usa o Google Gemini AI para gerar mapas mentais automaticamente. Esta seção explica como o JSON é gerado e como a IA processa comandos.

### 8.1 Arquitetura Cognitiva

A IA usa princípios de ciência cognitiva para estruturar mapas:

| Teoria | Aplicação |
|--------|-----------|
| **Dual Coding (Paivio)** | Combina texto com imagens icônicas para melhorar retenção |
| **Cognitive Load (Sweller)** | Máximo de 5-7 itens por nó pai |
| **Gestalt** | Usa cores e formas consistentes por ramo semântico |
| **Radial (Buzan)** | Mapas novos usam estrutura radial com 3-5 ramos principais |
| **Hierárquico (Novak)** | Expansão de tópicos específicos usa hierarquia |

### 8.2 Formato de Resposta da IA

Quando a IA gera um mapa, retorna JSON neste formato:

```typescript
interface AIGeneratedMap {
  question: string;      // Explicação científica da estrutura
  visualTheme: string;   // Estilo artístico para imagens
  options: [{
    label: string;       // Nome da opção
    reasoning: string;   // Justificativa cognitiva
    nodes: Array<{
      id: string;
      label: string;
      description: string;  // Markdown obrigatório
      color: string;        // Hex code
      shape: NodeShape;
      imagePrompt?: string; // Para geração de imagem
    }>;
    edges: Array<{
      source: string;
      target: string;
      direction: "left" | "right" | "top" | "bottom";
    }>;
  }];
}
```

### 8.3 Comandos de Modificação

A IA reconhece comandos para modificar nós existentes:

**Palavras-chave de modificação:**

| Português | Inglês |
|-----------|--------|
| mude a cor | change color |
| troque a cor | change the color |
| altere a forma | change shape |
| pinte | paint |
| colorir | recolor |
| modifique | modify |
| atualize | update |

**Exemplo de resposta de modificação:**

```json
{
  "reasoning": "Cor alterada para azul em todos os nodes",
  "modifications": [
    { "nodeId": "node1", "color": "#3B82F6" },
    { "nodeId": "node2", "color": "#3B82F6" }
  ]
}
```

### 8.4 Geração de Imagens

A IA pode gerar imagens icônicas para nós usando `imagePrompt`:

```json
{
  "data": {
    "imageUrl": "data:image/png;base64,..."
  }
}
```

**Regras de geração:**
- Apenas ~20% dos nós devem ter imagens (evita sobrecarga)
- Prioridade: Tópico central > Categorias principais > Exemplos concretos
- Estilo: Ícones minimalistas, fundo branco/transparente

### 8.5 Modo Manual (Sem API Key)

Se você não tem uma API Key do Gemini, o FlowGraph gera um prompt para usar em:
- ChatGPT
- Claude
- DeepSeek
- Outros LLMs

O prompt gerado segue o mesmo schema e pode ser importado de volta ao FlowGraph.

---

## 9. Atalhos de Teclado

Para edição rápida via interface:

| Atalho | Ação |
|--------|------|
| `Tab` | Criar nó filho (à direita do selecionado) |
| `Enter` | Criar nó irmão (abaixo do atual) |
| `Delete` / `Backspace` | Deletar nós/conexões selecionadas |
| `Ctrl+Z` / `Cmd+Z` | Desfazer |
| `Ctrl+Y` / `Cmd+Y` | Refazer |
| `Ctrl+Shift+Z` | Refazer (alternativo) |
| `Ctrl+C` / `Cmd+C` | Copiar nós selecionados |
| `Ctrl+V` / `Cmd+V` | Colar nós (com offset) |

---

## 10. Algoritmos de Layout

### 10.1 Layout Automático

O FlowGraph usa um algoritmo de layout balanceado:

```
HORIZONTAL_GAP = 300px   // Distância pai→filho horizontal
VERTICAL_GAP = 50px      // Distância mínima entre irmãos
ROOT_MARGIN = 100px      // Espaço extra ao redor da raiz
```

**Processo:**
1. Identifica nó raiz (ID "root" ou primeiro sem conexões de entrada)
2. Divide filhos em ramos esquerdo e direito para balanceamento
3. Calcula espaço vertical necessário para subárvores
4. Posiciona nós evitando sobreposição
5. Nós órfãos são empilhados abaixo

### 10.2 Posicionamento Inteligente

Ao criar nós via atalhos, posições são calculadas automaticamente:

```typescript
findSmartPosition(allNodes, parentNode, side)
// Retorna {x, y} otimizado evitando colisões
// side: 'left' | 'right' | 'top' | 'bottom'
```

---

## 11. Performance e Limites

| Métrica | Recomendado | Máximo |
|---------|-------------|--------|
| Número de nós | ~500 | ~1000 |
| Número de conexões | ~1000 | ~2000 |
| Zoom mínimo | 0.5x | 0.1x |
| Zoom máximo | 2x | 5x |
| Largura do nó | 100-400px | 50-1000px |
| Altura do nó | 50-300px | 30-1000px |

**Otimizações:**
- Auto-save com debounce de 1 segundo
- Histórico de undo/redo baseado em snapshots
- Renderização apenas de nós visíveis no viewport

---

## Apêndice A: Template Vazio

```json
{
  "id": "",
  "version": "1.0.0",
  "metadata": {
    "name": "Novo Mapa Mental",
    "createdAt": 0,
    "lastModified": 0
  },
  "mode": "mindmap",
  "viewport": {
    "x": 500,
    "y": 300,
    "zoom": 1
  },
  "nodes": [],
  "edges": [],
  "config": {
    "backgroundColor": null
  }
}
```

---

## Apêndice B: Changelog do Formato

| Versão | Data | Mudanças |
|--------|------|----------|
| 1.0.0 | 2024 | Versão inicial com suporte a mindmap |

---

## Apêndice C: Referências

- Tipos: `src/features/graph/types.ts`
- Formas: `src/features/graph/config/shapes.ts`
- Temas: `src/features/graph/config/themes.ts`
- Cores: `src/shared/utils/color.ts`
- IA/Gemini: `src/features/ai/gemini.ts`
- Persistência: `src/shared/utils/persistence.ts`
- Schema JSON: `docs/flowgraph.schema.json`
- Layout: `src/features/graph/layout/`

---

## Apêndice D: Arquitetura do Projeto

```
src/
├── features/
│   ├── graph/
│   │   ├── types.ts          # Tipos NodeData, EdgeData, FlowProject
│   │   ├── config/
│   │   │   ├── shapes.ts     # 10 formas de nós disponíveis
│   │   │   └── themes.ts     # 8 temas de cores
│   │   └── layout/           # Algoritmos de posicionamento
│   └── ai/
│       └── gemini.ts         # Integração Google Gemini
├── shared/
│   └── utils/
│       ├── color.ts          # Paleta Dracula, utilitários de cor
│       ├── persistence.ts    # IndexedDB, import/export
│       └── id-generator.ts   # Geração de IDs únicos
└── components/               # Componentes React
docs/
├── flowgraph.schema.json     # Schema para validação JSON
├── JSON_FORMAT_GUIDE.md      # Este documento
└── JSON_SCHEMA.md            # Documentação legada
```

---

*Tutorial atualizado em Janeiro 2026. Versão do formato: 1.0.0*
