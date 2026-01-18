# Tutorial Completo: Criação de Mapas Mentais via JSON

Este tutorial técnico destina-se a **power users** que desejam criar, editar ou automatizar mapas mentais manipulando diretamente o arquivo JSON do FlowGraph.

## Sumário

1. [Visão Geral da Estrutura](#1-visão-geral-da-estrutura)
2. [Campos Obrigatórios do Projeto](#2-campos-obrigatórios-do-projeto)
3. [Viewport e Sistema de Coordenadas](#3-viewport-e-sistema-de-coordenadas)
4. [Anatomia Completa de um Nó](#4-anatomia-completa-de-um-nó)
5. [Anatomia Completa de uma Conexão (Edge)](#5-anatomia-completa-de-uma-conexão-edge)
6. [Formas Disponíveis (Shapes)](#6-formas-disponíveis-shapes)
7. [Sistema de Cores](#7-sistema-de-cores)
8. [Checklists e Listas de Tarefas](#8-checklists-e-listas-de-tarefas)
9. [Descrições em Markdown](#9-descrições-em-markdown)
10. [Imagens em Nós](#10-imagens-em-nós)
11. [Badges e Indicadores Visuais](#11-badges-e-indicadores-visuais)
12. [Status de Nó](#12-status-de-nó)
13. [Handles e Conectores](#13-handles-e-conectores)
14. [Colapsar Subárvores](#14-colapsar-subárvores)
15. [Configuração do Projeto](#15-configuração-do-projeto)
16. [Validação com JSON Schema](#16-validação-com-json-schema)
17. [Exemplos Práticos Progressivos](#17-exemplos-práticos-progressivos)
18. [Boas Práticas e Dicas](#18-boas-práticas-e-dicas)
19. [Troubleshooting](#19-troubleshooting)
20. [Referência Rápida](#20-referência-rápida)

---

## 1. Visão Geral da Estrutura

Um arquivo FlowGraph (`.json`) segue a estrutura `FlowProject`:

```json
{
  "$schema": "https://flowgraph.app/schema/flowproject.json",
  "id": "string",
  "version": "1.0.0",
  "metadata": { ... },
  "mode": "mindmap",
  "viewport": { ... },
  "config": { ... },
  "nodes": [ ... ],
  "edges": [ ... ]
}
```

### Hierarquia de Dados

```
FlowProject
├── id (identificador único)
├── version (versão do formato)
├── metadata
│   ├── name (nome do projeto)
│   ├── createdAt (timestamp)
│   └── lastModified (timestamp)
├── mode ("mindmap")
├── viewport
│   ├── x (offset horizontal)
│   ├── y (offset vertical)
│   └── zoom (escala)
├── config (opcional)
│   └── backgroundColor
├── nodes[] (array de nós)
│   └── NodeData
└── edges[] (array de conexões)
    └── EdgeData
```

---

## 2. Campos Obrigatórios do Projeto

### 2.1 Identificador (`id`)

```json
"id": "meu-projeto-2024"
```

- **Tipo:** `string`
- **Requisitos:** Mínimo 1 caractere, deve ser único entre seus projetos
- **Uso:** Chave primária no IndexedDB para persistência

### 2.2 Versão (`version`)

```json
"version": "1.0.0"
```

- **Tipo:** `string`
- **Formato:** Semantic Versioning (`MAJOR.MINOR.PATCH`)
- **Padrão regex:** `^\d+\.\d+\.\d+$`
- **Valor recomendado:** `"1.0.0"`

### 2.3 Metadados (`metadata`)

```json
"metadata": {
  "name": "Planejamento Q1 2024",
  "createdAt": 1705420800000,
  "lastModified": 1705507200000
}
```

| Campo | Tipo | Descrição | Requisitos |
|-------|------|-----------|------------|
| `name` | `string` | Nome exibido do projeto | 1-200 caracteres |
| `createdAt` | `number` | Timestamp Unix (ms) da criação | ≥ 0 |
| `lastModified` | `number` | Timestamp Unix (ms) da última edição | ≥ 0 |

**Gerando timestamps em JavaScript:**
```javascript
const timestamp = Date.now(); // 1705420800000
```

### 2.4 Modo (`mode`)

```json
"mode": "mindmap"
```

- **Tipo:** `string` (enum)
- **Valores válidos:** `"mindmap"` (único suportado atualmente)

---

## 3. Viewport e Sistema de Coordenadas

### 3.1 Estrutura do Viewport

```json
"viewport": {
  "x": 600,
  "y": 400,
  "zoom": 1
}
```

| Campo | Tipo | Descrição | Limites |
|-------|------|-----------|---------|
| `x` | `number` | Offset horizontal (câmera) | Qualquer número |
| `y` | `number` | Offset vertical (câmera) | Qualquer número |
| `zoom` | `number` | Escala de visualização | 0.1 a 5.0 |

### 3.2 Entendendo o Sistema de Coordenadas

O FlowGraph utiliza dois sistemas de coordenadas:

1. **Coordenadas de Tela (Screen):** Relativas à janela do navegador (0,0 no canto superior esquerdo)
2. **Coordenadas de Mundo (World):** Relativas ao canvas infinito

**Fórmula de conversão:**
```
screenX = (worldX * zoom) + viewport.x
screenY = (worldY * zoom) + viewport.y
```

**Exemplo prático:**
```json
{
  "viewport": { "x": 600, "y": 400, "zoom": 1 },
  "nodes": [{
    "position": { "x": 0, "y": 0 }
  }]
}
```
Neste caso, o nó em `(0, 0)` no mundo aparecerá em `(600, 400)` na tela.

### 3.3 Configurações Recomendadas de Viewport

| Cenário | x | y | zoom | Descrição |
|---------|---|---|------|-----------|
| Centralizado | 600 | 400 | 1 | Nó raiz no centro de tela 1200x800 |
| Zoom out | 400 | 300 | 0.5 | Visão geral (50%) |
| Zoom in | 800 | 500 | 1.5 | Foco em detalhes (150%) |
| Tela grande | 960 | 540 | 1 | Monitor Full HD |

---

## 4. Anatomia Completa de um Nó

### 4.1 Estrutura NodeData

```json
{
  "id": "node-001",
  "type": "mindmap_node",
  "label": "Título do Nó",
  "position": { "x": 0, "y": 0 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0,
  "color": "#6366f1",
  "handles": {
    "top": 1,
    "bottom": 1,
    "left": 1,
    "right": 1
  },
  "data": {
    "shape": "standard",
    "description": "Descrição em **Markdown**",
    "imageUrl": "https://exemplo.com/imagem.png",
    "checklist": []
  },
  "status": "idle",
  "executionTime": "1.2s",
  "badges": {
    "count": 5,
    "warning": false,
    "error": false,
    "errorMessage": ""
  }
}
```

### 4.2 Campos Obrigatórios de Nó

| Campo | Tipo | Padrão | Descrição |
|-------|------|--------|-----------|
| `id` | `string` | - | Identificador único (min. 1 char) |
| `type` | `string` | `"mindmap_node"` | Tipo do bloco |
| `label` | `string` | - | Texto principal exibido |
| `position` | `Position` | - | `{ x: number, y: number }` |
| `width` | `number` | `256` | Largura em pixels (50-1000) |
| `height` | `number` | `100` | Altura em pixels (30-1000) |
| `inputs` | `integer` | `0` | Campo legado (manter 0) |
| `outputs` | `integer` | `0` | Campo legado (manter 0) |

### 4.3 Campos Opcionais de Nó

| Campo | Tipo | Padrão | Descrição |
|-------|------|--------|-----------|
| `color` | `string` | `"#6366f1"` | Cor hexadecimal do cabeçalho |
| `handles` | `ConnectorConfig` | 1 cada lado | Conectores por lado |
| `data` | `NodeExtraData` | `{}` | Dados extras (shape, descrição, etc.) |
| `status` | `NodeStatus` | `"idle"` | Estado visual |
| `executionTime` | `string` | - | Tempo exibido (formato livre) |
| `badges` | `NodeBadges` | - | Indicadores visuais |

---

## 5. Anatomia Completa de uma Conexão (Edge)

### 5.1 Estrutura EdgeData

```json
{
  "id": "edge-001",
  "source": "node-raiz",
  "sourceHandle": 0,
  "sourceHandleSide": "right",
  "target": "node-filho",
  "targetHandle": 0,
  "targetHandleSide": "left",
  "color": "#6366f1",
  "collapsed": false
}
```

### 5.2 Campos Obrigatórios de Edge

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | `string` | Identificador único da conexão |
| `source` | `string` | ID do nó de origem |
| `sourceHandle` | `integer` | Índice do conector de origem (geralmente 0) |
| `target` | `string` | ID do nó de destino |
| `targetHandle` | `integer` | Índice do conector de destino (geralmente 0) |

### 5.3 Campos Opcionais de Edge

| Campo | Tipo | Padrão | Descrição |
|-------|------|--------|-----------|
| `sourceHandleSide` | `HandleSide` | - | Lado de saída: `top`, `bottom`, `left`, `right` |
| `targetHandleSide` | `HandleSide` | - | Lado de entrada |
| `color` | `string` | herda do source | Cor da linha (hexadecimal) |
| `collapsed` | `boolean` | `false` | Oculta subárvore quando `true` |

### 5.4 Direcionamento das Conexões

Para mapas mentais clássicos, use estas convenções:

| Posição do Filho | sourceHandleSide | targetHandleSide |
|------------------|------------------|------------------|
| À direita | `right` | `left` |
| À esquerda | `left` | `right` |
| Abaixo | `bottom` | `top` |
| Acima | `top` | `bottom` |

**Exemplo: Mapa mental horizontal**
```
[Raiz] ─right──left─▶ [Filho Direita]
[Raiz] ◀─left──right─ [Filho Esquerda]
```

---

## 6. Formas Disponíveis (Shapes)

O campo `data.shape` define a forma visual do nó. Há **10 formas** disponíveis:

| ID | Nome | Visual | Uso Recomendado |
|----|------|--------|-----------------|
| `standard` | Card | Cantos arredondados médios | Uso geral |
| `square` | Sharp | Cantos retos | Tópicos técnicos |
| `pill` | Pill | Totalmente arredondado | Tópico central |
| `soft` | Soft | Cantos muito arredondados | Ideias abstratas |
| `message` | Talk | Balão de fala | Citações, diálogos |
| `window` | Window | Topo arredondado, base reta | Títulos, headers |
| `leaf_r` | Leaf R | Folha diagonal (direita) | Elementos orgânicos |
| `leaf_l` | Leaf L | Folha diagonal (esquerda) | Elementos orgânicos |
| `tech` | Tech | Cantos opostos cortados | Tecnologia, sistemas |
| `bracket` | Bracket | Bordas laterais destacadas | Categorias, grupos |

### Exemplo de Uso

```json
{
  "id": "topico-central",
  "type": "mindmap_node",
  "label": "Ideia Principal",
  "position": { "x": 0, "y": 0 },
  "width": 280,
  "height": 100,
  "inputs": 0,
  "outputs": 0,
  "color": "#6366f1",
  "data": {
    "shape": "pill"
  }
}
```

### Visualização ASCII das Formas

```
standard:    ╭──────────╮      square:     ┌──────────┐
             │          │                  │          │
             ╰──────────╯                  └──────────┘

pill:        (          )      soft:       ╭──────────╮
             (          )                  │          │
             (          )                  ╰──────────╯

message:     ╭──────────╮      window:     ╭──────────╮
             │          │                  │          │
             ╰─────────╯                   └──────────┘

tech:        ╭──────────┐      bracket:    ║──────────║
             │          │                  ║          ║
             └──────────╯                  ║──────────║
```

---

## 7. Sistema de Cores

### 7.1 Formato de Cor

O FlowGraph aceita cores em formato **hexadecimal**:

- **6 dígitos:** `#RRGGBB` (ex: `#6366f1`)
- **3 dígitos:** `#RGB` (ex: `#fff`)

**Regex de validação:** `^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$`

### 7.2 Paleta Padrão do FlowGraph

| Cor | Hexadecimal | Uso Sugerido |
|-----|-------------|--------------|
| Indigo | `#6366f1` | Tópico central, padrão |
| Verde | `#22c55e` | Conclusões, aprovações |
| Vermelho | `#ef4444` | Alertas, problemas |
| Azul | `#3b82f6` | Informações, dados |
| Amarelo | `#eab308` | Atenção, pendências |
| Roxo | `#a855f7` | Criatividade, ideias |
| Rosa | `#ec4899` | Destaques especiais |
| Laranja | `#f97316` | Ações, urgência |
| Ciano | `#06b6d4` | Tecnologia, processos |
| Cinza | `#6b7280` | Notas secundárias |

### 7.3 Temas Predefinidos

O FlowGraph possui temas visuais globais. Aqui estão as cores de cada tema para referência:

| Tema | Background | Primária | Secundária |
|------|------------|----------|------------|
| Flow Default | `#0f172a` | `#6366f1` | `#94a3b8` |
| Dracula | `#282a36` | `#ff79c6` | `#bd93f9` |
| Monokai | `#272822` | `#a6e22e` | `#f92672` |
| Nord | `#2e3440` | `#88c0d0` | `#d8dee9` |
| Solarized | `#002b36` | `#b58900` | `#839496` |
| Gruvbox | `#282828` | `#fe8019` | `#ebdbb2` |
| Cyberpunk | `#000000` | `#ff0055` | `#ffee00` |
| Light | `#f8fafc` | `#3b82f6` | `#0f172a` |

---

## 8. Checklists e Listas de Tarefas

### 8.1 Estrutura da Checklist

```json
"data": {
  "checklist": [
    {
      "id": "task-001",
      "text": "Pesquisar concorrentes",
      "completed": true
    },
    {
      "id": "task-002",
      "text": "Definir MVP",
      "completed": false
    },
    {
      "id": "task-003",
      "text": "Criar protótipo",
      "completed": false
    }
  ]
}
```

### 8.2 Campos do ChecklistItem

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `id` | `string` | Sim | ID único do item |
| `text` | `string` | Sim | Texto da tarefa |
| `completed` | `boolean` | Sim | Estado de conclusão |

### 8.3 Exemplo Completo com Checklist

```json
{
  "id": "node-tarefas",
  "type": "mindmap_node",
  "label": "Sprint 1",
  "position": { "x": 350, "y": 0 },
  "width": 256,
  "height": 180,
  "inputs": 0,
  "outputs": 0,
  "color": "#22c55e",
  "data": {
    "shape": "standard",
    "checklist": [
      { "id": "1", "text": "Setup do projeto", "completed": true },
      { "id": "2", "text": "Autenticação", "completed": true },
      { "id": "3", "text": "Dashboard", "completed": false },
      { "id": "4", "text": "Testes E2E", "completed": false }
    ]
  },
  "badges": {
    "count": 4
  }
}
```

> **Dica:** O `height` do nó deve aumentar proporcionalmente ao número de itens da checklist (~30px por item adicional).

---

## 9. Descrições em Markdown

### 9.1 Suporte a GitHub Flavored Markdown (GFM)

O campo `data.description` suporta **Markdown** completo:

```json
"data": {
  "description": "# Título Principal\n\n## Subtítulo\n\nTexto com **negrito**, *itálico* e `código inline`.\n\n- Item 1\n- Item 2\n- Item 3\n\n```javascript\nconst x = 42;\n```\n\n> Citação em bloco\n\n[Link externo](https://exemplo.com)"
}
```

### 9.2 Elementos Suportados

| Elemento | Sintaxe | Renderização |
|----------|---------|--------------|
| Título H1 | `# Texto` | Grande, negrito |
| Título H2 | `## Texto` | Médio, negrito |
| Título H3 | `### Texto` | Pequeno, negrito |
| **Negrito** | `**texto**` | Texto em negrito |
| *Itálico* | `*texto*` | Texto em itálico |
| ~~Riscado~~ | `~~texto~~` | Texto riscado |
| `Código` | `` `código` `` | Monospace com fundo |
| Lista | `- item` | Bullets |
| Lista numerada | `1. item` | Números |
| Link | `[texto](url)` | Link clicável |
| Citação | `> texto` | Bloco indentado |
| Bloco código | ` ```lang ``` ` | Syntax highlight |
| Linha horizontal | `---` | Separador |

### 9.3 Exemplo Avançado de Descrição

```json
{
  "id": "doc-node",
  "type": "mindmap_node",
  "label": "Documentação API",
  "position": { "x": 0, "y": 0 },
  "width": 300,
  "height": 250,
  "inputs": 0,
  "outputs": 0,
  "color": "#3b82f6",
  "data": {
    "shape": "window",
    "description": "# API de Usuários\n\n## Endpoints\n\n### GET /users\nRetorna lista paginada.\n\n```json\n{\n  \"data\": [...],\n  \"total\": 100\n}\n```\n\n### POST /users\nCria novo usuário.\n\n**Campos obrigatórios:**\n- `name`\n- `email`\n\n> Requer autenticação JWT"
  }
}
```

---

## 10. Imagens em Nós

### 10.1 Adicionando Imagens

```json
"data": {
  "imageUrl": "https://exemplo.com/diagrama.png"
}
```

### 10.2 Requisitos da Imagem

- **Formato:** URL completa (`https://...`)
- **CORS:** A imagem deve permitir carregamento cross-origin
- **Formatos suportados:** PNG, JPG, JPEG, GIF, WebP, SVG

### 10.3 Exemplo com Imagem

```json
{
  "id": "node-arquitetura",
  "type": "mindmap_node",
  "label": "Arquitetura do Sistema",
  "position": { "x": 0, "y": 0 },
  "width": 320,
  "height": 280,
  "inputs": 0,
  "outputs": 0,
  "color": "#6366f1",
  "data": {
    "shape": "standard",
    "imageUrl": "https://miro.medium.com/max/1400/1*example-arch.png",
    "description": "Diagrama de componentes principais."
  }
}
```

### 10.4 Serviços de Hospedagem Compatíveis

| Serviço | Compatível | Notas |
|---------|------------|-------|
| GitHub Raw | ✅ | `raw.githubusercontent.com/...` |
| Imgur | ✅ | `i.imgur.com/...` |
| Cloudinary | ✅ | URL direta |
| AWS S3 | ✅ | Com CORS configurado |
| Google Drive | ⚠️ | Requer configuração especial |
| Dropbox | ⚠️ | Usar `?raw=1` no final |

---

## 11. Badges e Indicadores Visuais

### 11.1 Estrutura NodeBadges

```json
"badges": {
  "count": 5,
  "warning": true,
  "error": false,
  "errorMessage": "Tarefa atrasada"
}
```

### 11.2 Campos de Badges

| Campo | Tipo | Padrão | Descrição |
|-------|------|--------|-----------|
| `count` | `integer` | - | Número exibido no badge (canto superior) |
| `warning` | `boolean` | `false` | Indicador amarelo de alerta |
| `error` | `boolean` | `false` | Indicador vermelho de erro |
| `errorMessage` | `string` | - | Tooltip exibido no hover do erro |

### 11.3 Casos de Uso

```json
// Contador de subitens
"badges": { "count": 12 }

// Alerta de atenção
"badges": { "warning": true }

// Erro com mensagem
"badges": {
  "error": true,
  "errorMessage": "Conexão perdida com o servidor"
}

// Combinação
"badges": {
  "count": 3,
  "warning": true,
  "error": false
}
```

---

## 12. Status de Nó

### 12.1 Valores de NodeStatus

| Status | Visual | Uso |
|--------|--------|-----|
| `idle` | Normal | Estado padrão |
| `running` | Pulsando | Processamento em andamento |
| `success` | Destaque verde | Operação bem-sucedida |
| `error` | Destaque vermelho | Falha ou erro |

### 12.2 Exemplo com Status

```json
{
  "id": "processo-1",
  "type": "mindmap_node",
  "label": "Validação de Dados",
  "position": { "x": 0, "y": 0 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0,
  "color": "#6366f1",
  "status": "success",
  "executionTime": "2.5s"
}
```

---

## 13. Handles e Conectores

### 13.1 Estrutura ConnectorConfig

```json
"handles": {
  "top": 1,
  "bottom": 1,
  "left": 1,
  "right": 1
}
```

### 13.2 Configurações Comuns

| Cenário | top | bottom | left | right |
|---------|-----|--------|------|-------|
| Padrão (omni) | 1 | 1 | 1 | 1 |
| Apenas horizontal | 0 | 0 | 1 | 1 |
| Apenas vertical | 1 | 1 | 0 | 0 |
| Raiz (saídas) | 0 | 1 | 0 | 1 |
| Folha (entradas) | 1 | 0 | 1 | 0 |
| Múltiplos | 2 | 2 | 2 | 2 |

### 13.3 Múltiplos Conectores

Para nós com muitas conexões no mesmo lado:

```json
{
  "id": "hub-central",
  "type": "mindmap_node",
  "label": "Hub de Distribuição",
  "position": { "x": 0, "y": 0 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0,
  "handles": {
    "top": 0,
    "bottom": 0,
    "left": 1,
    "right": 5
  }
}
```

---

## 14. Colapsar Subárvores

### 14.1 Propriedade `collapsed`

Quando `collapsed: true` em uma edge, o nó de destino e toda sua subárvore ficam ocultos.

```json
{
  "id": "edge-1",
  "source": "raiz",
  "sourceHandle": 0,
  "sourceHandleSide": "right",
  "target": "subtopico-grande",
  "targetHandle": 0,
  "targetHandleSide": "left",
  "collapsed": true
}
```

### 14.2 Comportamento

- O nó `subtopico-grande` fica oculto
- Todas as conexões partindo de `subtopico-grande` ficam ocultas
- Todos os nós descendentes ficam ocultos
- Um indicador visual mostra que há conteúdo colapsado

---

## 15. Configuração do Projeto

### 15.1 Estrutura ProjectConfig

```json
"config": {
  "backgroundColor": "#1a1a2e"
}
```

### 15.2 Campos Disponíveis

| Campo | Tipo | Padrão | Descrição |
|-------|------|--------|-----------|
| `backgroundColor` | `string \| null` | `null` | Cor de fundo do canvas |

### 15.3 Exemplo

```json
{
  "id": "projeto-dark",
  "version": "1.0.0",
  "config": {
    "backgroundColor": "#0f0f23"
  },
  ...
}
```

Se `backgroundColor` for `null` ou omitido, usa a cor do tema ativo.

---

## 16. Validação com JSON Schema

### 16.1 Usando o Schema

Adicione a referência ao schema no início do arquivo para autocomplete em editores:

```json
{
  "$schema": "https://flowgraph.app/schema/flowproject.json",
  "id": "meu-projeto",
  ...
}
```

### 16.2 Validação Local

O schema está disponível em `docs/flowgraph.schema.json`. Para validar:

**Via Node.js (ajv):**
```javascript
const Ajv = require('ajv');
const schema = require('./docs/flowgraph.schema.json');
const project = require('./meu-projeto.json');

const ajv = new Ajv();
const validate = ajv.compile(schema);
const valid = validate(project);

if (!valid) {
  console.error(validate.errors);
}
```

**Via CLI (ajv-cli):**
```bash
npx ajv-cli validate -s docs/flowgraph.schema.json -d meu-projeto.json
```

### 16.3 Regras de Validação Principais

1. **IDs únicos:** Cada nó e edge deve ter `id` único
2. **Referências válidas:** `source` e `target` em edges devem existir em `nodes`
3. **Formato de cor:** Deve seguir `#XXXXXX` ou `#XXX`
4. **Zoom limitado:** Entre 0.1 e 5.0
5. **Timestamps positivos:** `createdAt` e `lastModified` ≥ 0

---

## 17. Exemplos Práticos Progressivos

### 17.1 Exemplo Mínimo (1 nó)

```json
{
  "id": "exemplo-minimo",
  "version": "1.0.0",
  "metadata": {
    "name": "Mapa Simples",
    "createdAt": 1705420800000,
    "lastModified": 1705420800000
  },
  "mode": "mindmap",
  "viewport": { "x": 500, "y": 300, "zoom": 1 },
  "nodes": [
    {
      "id": "raiz",
      "type": "mindmap_node",
      "label": "Minha Ideia",
      "position": { "x": 0, "y": 0 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0
    }
  ],
  "edges": []
}
```

### 17.2 Exemplo Básico (Raiz + 2 Filhos)

```json
{
  "id": "exemplo-basico",
  "version": "1.0.0",
  "metadata": {
    "name": "Planejamento Básico",
    "createdAt": 1705420800000,
    "lastModified": 1705420800000
  },
  "mode": "mindmap",
  "viewport": { "x": 600, "y": 400, "zoom": 1 },
  "nodes": [
    {
      "id": "raiz",
      "type": "mindmap_node",
      "label": "Projeto X",
      "position": { "x": 0, "y": 0 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#6366f1",
      "data": { "shape": "pill" }
    },
    {
      "id": "filho-1",
      "type": "mindmap_node",
      "label": "Fase 1: Pesquisa",
      "position": { "x": 350, "y": -60 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#22c55e"
    },
    {
      "id": "filho-2",
      "type": "mindmap_node",
      "label": "Fase 2: Desenvolvimento",
      "position": { "x": 350, "y": 60 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#3b82f6"
    }
  ],
  "edges": [
    {
      "id": "e1",
      "source": "raiz",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "filho-1",
      "targetHandle": 0,
      "targetHandleSide": "left"
    },
    {
      "id": "e2",
      "source": "raiz",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "filho-2",
      "targetHandle": 0,
      "targetHandleSide": "left"
    }
  ]
}
```

### 17.3 Exemplo Intermediário (Hierarquia com Estilos)

```json
{
  "id": "exemplo-intermediario",
  "version": "1.0.0",
  "metadata": {
    "name": "Estratégia de Marketing",
    "createdAt": 1705420800000,
    "lastModified": 1705420800000
  },
  "mode": "mindmap",
  "viewport": { "x": 700, "y": 450, "zoom": 0.9 },
  "config": {
    "backgroundColor": "#0f172a"
  },
  "nodes": [
    {
      "id": "centro",
      "type": "mindmap_node",
      "label": "Estratégia 2024",
      "position": { "x": 0, "y": 0 },
      "width": 280,
      "height": 120,
      "inputs": 0,
      "outputs": 0,
      "color": "#6366f1",
      "data": {
        "shape": "pill",
        "description": "# Visão Geral\n\nPlano estratégico para crescimento sustentável."
      }
    },
    {
      "id": "digital",
      "type": "mindmap_node",
      "label": "Marketing Digital",
      "position": { "x": 400, "y": -150 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#3b82f6",
      "data": { "shape": "tech" }
    },
    {
      "id": "seo",
      "type": "mindmap_node",
      "label": "SEO",
      "position": { "x": 750, "y": -200 },
      "width": 200,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#22c55e",
      "data": {
        "checklist": [
          { "id": "1", "text": "Auditoria técnica", "completed": true },
          { "id": "2", "text": "Keyword research", "completed": false }
        ]
      },
      "badges": { "count": 2 }
    },
    {
      "id": "social",
      "type": "mindmap_node",
      "label": "Redes Sociais",
      "position": { "x": 750, "y": -100 },
      "width": 200,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#ec4899",
      "data": { "shape": "message" }
    },
    {
      "id": "offline",
      "type": "mindmap_node",
      "label": "Marketing Offline",
      "position": { "x": 400, "y": 150 },
      "width": 256,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#f97316",
      "data": { "shape": "standard" }
    },
    {
      "id": "eventos",
      "type": "mindmap_node",
      "label": "Eventos",
      "position": { "x": 750, "y": 100 },
      "width": 200,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#a855f7"
    },
    {
      "id": "print",
      "type": "mindmap_node",
      "label": "Material Impresso",
      "position": { "x": 750, "y": 200 },
      "width": 200,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#6b7280",
      "status": "idle"
    }
  ],
  "edges": [
    {
      "id": "e1",
      "source": "centro",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "digital",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#3b82f6"
    },
    {
      "id": "e2",
      "source": "centro",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "offline",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#f97316"
    },
    {
      "id": "e3",
      "source": "digital",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "seo",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#22c55e"
    },
    {
      "id": "e4",
      "source": "digital",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "social",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#ec4899"
    },
    {
      "id": "e5",
      "source": "offline",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "eventos",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#a855f7"
    },
    {
      "id": "e6",
      "source": "offline",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "print",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#6b7280"
    }
  ]
}
```

### 17.4 Exemplo Avançado (Todas as Features)

```json
{
  "$schema": "https://flowgraph.app/schema/flowproject.json",
  "id": "exemplo-avancado-completo",
  "version": "1.0.0",
  "metadata": {
    "name": "Sistema de Gestão - Arquitetura Completa",
    "createdAt": 1705420800000,
    "lastModified": 1705507200000
  },
  "mode": "mindmap",
  "viewport": {
    "x": 800,
    "y": 500,
    "zoom": 0.8
  },
  "config": {
    "backgroundColor": "#0f172a"
  },
  "nodes": [
    {
      "id": "root",
      "type": "mindmap_node",
      "label": "Sistema de Gestão Empresarial",
      "position": { "x": 0, "y": 0 },
      "width": 320,
      "height": 150,
      "inputs": 0,
      "outputs": 0,
      "color": "#6366f1",
      "handles": { "top": 1, "bottom": 1, "left": 2, "right": 2 },
      "data": {
        "shape": "pill",
        "description": "# ERP Cloud\n\n**Versão:** 3.0.0\n\nSistema integrado de gestão empresarial com módulos para:\n- Financeiro\n- RH\n- Estoque\n- Vendas"
      },
      "status": "success",
      "badges": { "count": 4 }
    },
    {
      "id": "modulo-financeiro",
      "type": "mindmap_node",
      "label": "Módulo Financeiro",
      "position": { "x": 450, "y": -250 },
      "width": 280,
      "height": 180,
      "inputs": 0,
      "outputs": 0,
      "color": "#22c55e",
      "data": {
        "shape": "window",
        "description": "## Funcionalidades\n\n- Contas a pagar/receber\n- Fluxo de caixa\n- DRE automático\n- Integração bancária",
        "checklist": [
          { "id": "f1", "text": "Conciliação bancária", "completed": true },
          { "id": "f2", "text": "Boletos automáticos", "completed": true },
          { "id": "f3", "text": "PIX integrado", "completed": false }
        ]
      },
      "badges": { "count": 3, "warning": true }
    },
    {
      "id": "modulo-rh",
      "type": "mindmap_node",
      "label": "Módulo RH",
      "position": { "x": 450, "y": -50 },
      "width": 280,
      "height": 140,
      "inputs": 0,
      "outputs": 0,
      "color": "#ec4899",
      "data": {
        "shape": "soft",
        "description": "Gestão completa de colaboradores, folha de pagamento e benefícios."
      },
      "status": "running",
      "executionTime": "Em desenvolvimento"
    },
    {
      "id": "modulo-estoque",
      "type": "mindmap_node",
      "label": "Módulo Estoque",
      "position": { "x": 450, "y": 100 },
      "width": 280,
      "height": 120,
      "inputs": 0,
      "outputs": 0,
      "color": "#f97316",
      "data": {
        "shape": "tech",
        "imageUrl": "https://via.placeholder.com/250x100?text=Warehouse+Diagram"
      }
    },
    {
      "id": "modulo-vendas",
      "type": "mindmap_node",
      "label": "Módulo Vendas",
      "position": { "x": 450, "y": 250 },
      "width": 280,
      "height": 120,
      "inputs": 0,
      "outputs": 0,
      "color": "#3b82f6",
      "data": { "shape": "standard" },
      "status": "idle"
    },
    {
      "id": "sub-contabil",
      "type": "mindmap_node",
      "label": "Contabilidade",
      "position": { "x": 850, "y": -300 },
      "width": 200,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#22c55e",
      "data": { "shape": "leaf_r" }
    },
    {
      "id": "sub-fiscal",
      "type": "mindmap_node",
      "label": "Fiscal",
      "position": { "x": 850, "y": -200 },
      "width": 200,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#22c55e",
      "data": { "shape": "leaf_r" }
    },
    {
      "id": "sub-crm",
      "type": "mindmap_node",
      "label": "CRM Integrado",
      "position": { "x": 850, "y": 200 },
      "width": 200,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#3b82f6",
      "data": { "shape": "message" }
    },
    {
      "id": "sub-ecommerce",
      "type": "mindmap_node",
      "label": "E-commerce",
      "position": { "x": 850, "y": 300 },
      "width": 200,
      "height": 80,
      "inputs": 0,
      "outputs": 0,
      "color": "#3b82f6",
      "data": { "shape": "bracket" },
      "badges": { "error": true, "errorMessage": "API instável - verificar integrações" }
    },
    {
      "id": "infra-esquerda",
      "type": "mindmap_node",
      "label": "Infraestrutura",
      "position": { "x": -450, "y": -100 },
      "width": 240,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#6b7280",
      "data": {
        "shape": "square",
        "description": "- AWS\n- Kubernetes\n- PostgreSQL"
      }
    },
    {
      "id": "seguranca-esquerda",
      "type": "mindmap_node",
      "label": "Segurança",
      "position": { "x": -450, "y": 50 },
      "width": 240,
      "height": 100,
      "inputs": 0,
      "outputs": 0,
      "color": "#ef4444",
      "data": {
        "shape": "tech",
        "description": "- OAuth 2.0\n- JWT\n- Criptografia AES-256"
      }
    }
  ],
  "edges": [
    {
      "id": "e-root-fin",
      "source": "root",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "modulo-financeiro",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#22c55e"
    },
    {
      "id": "e-root-rh",
      "source": "root",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "modulo-rh",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#ec4899"
    },
    {
      "id": "e-root-est",
      "source": "root",
      "sourceHandle": 1,
      "sourceHandleSide": "right",
      "target": "modulo-estoque",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#f97316"
    },
    {
      "id": "e-root-ven",
      "source": "root",
      "sourceHandle": 1,
      "sourceHandleSide": "right",
      "target": "modulo-vendas",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#3b82f6"
    },
    {
      "id": "e-fin-cont",
      "source": "modulo-financeiro",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "sub-contabil",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#22c55e"
    },
    {
      "id": "e-fin-fisc",
      "source": "modulo-financeiro",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "sub-fiscal",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#22c55e",
      "collapsed": false
    },
    {
      "id": "e-ven-crm",
      "source": "modulo-vendas",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "sub-crm",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#3b82f6"
    },
    {
      "id": "e-ven-ecom",
      "source": "modulo-vendas",
      "sourceHandle": 0,
      "sourceHandleSide": "right",
      "target": "sub-ecommerce",
      "targetHandle": 0,
      "targetHandleSide": "left",
      "color": "#3b82f6"
    },
    {
      "id": "e-root-infra",
      "source": "root",
      "sourceHandle": 0,
      "sourceHandleSide": "left",
      "target": "infra-esquerda",
      "targetHandle": 0,
      "targetHandleSide": "right",
      "color": "#6b7280"
    },
    {
      "id": "e-root-seg",
      "source": "root",
      "sourceHandle": 1,
      "sourceHandleSide": "left",
      "target": "seguranca-esquerda",
      "targetHandle": 0,
      "targetHandleSide": "right",
      "color": "#ef4444"
    }
  ]
}
```

---

## 18. Boas Práticas e Dicas

### 18.1 Organização de IDs

```
# Padrão recomendado: categoria-nome-numero
"id": "modulo-vendas-001"
"id": "subtopico-marketing-digital"
"id": "task-sprint1-auth"

# Evite
"id": "1"
"id": "node"
"id": "asd123"
```

### 18.2 Posicionamento Estratégico

**Espaçamento horizontal entre níveis:**
```
Nível 0 (Raiz):     x = 0
Nível 1 (Filhos):   x = 350-400
Nível 2 (Netos):    x = 700-800
Nível 3:            x = 1050-1200
```

**Espaçamento vertical entre irmãos:**
```
Nó pequeno (h=80):  gap = 30-50px
Nó médio (h=100):   gap = 50-70px
Nó grande (h=150+): gap = 80-100px
```

### 18.3 Uso Semântico de Cores

```json
// Hierarquia por importância
"#6366f1"  // Indigo - Tópico central/principal
"#3b82f6"  // Azul - Categorias principais
"#22c55e"  // Verde - Itens completos/positivos
"#f97316"  // Laranja - Atenção/em progresso
"#ef4444"  // Vermelho - Urgente/problema
"#6b7280"  // Cinza - Informação secundária
```

### 18.4 Altura Dinâmica

Calcule a altura aproximada baseada no conteúdo:

```
Base:                  80px
+ Descrição curta:     +30px
+ Descrição longa:     +60px
+ Cada item checklist: +28px
+ Imagem:              +120px
```

### 18.5 Performance com Muitos Nós

- Mantenha `zoom` em 0.5-1.5 para melhor performance
- Para mapas com 100+ nós, considere colapsar subárvores
- Use `handles` específicos em vez de 4 lados quando possível

---

## 19. Troubleshooting

### Erro: "Nó não aparece"

**Causa:** Posição fora do viewport
**Solução:** Ajuste `viewport.x` e `viewport.y` ou a posição do nó

```json
// Se nó está em x: 5000, ajuste viewport
"viewport": { "x": 5200, "y": 400, "zoom": 1 }
```

### Erro: "Conexão não renderiza"

**Causa:** IDs de source/target incorretos
**Solução:** Verifique se os IDs existem em `nodes`

```json
// Verifique se "origem" e "destino" existem
"edges": [{
  "source": "origem",    // Deve existir em nodes
  "target": "destino"    // Deve existir em nodes
}]
```

### Erro: "Cor não aplicada"

**Causa:** Formato de cor inválido
**Solução:** Use formato hexadecimal correto

```json
// Incorreto
"color": "red"
"color": "rgb(255,0,0)"
"color": "#GGGGGG"

// Correto
"color": "#ef4444"
"color": "#f00"
```

### Erro: "Arquivo não carrega"

**Causa:** JSON malformado
**Solução:** Valide o JSON antes de importar

```bash
# Validar JSON
cat meu-arquivo.json | python -m json.tool

# Ou use jsonlint
npx jsonlint meu-arquivo.json
```

### Erro: "Checklist não aparece"

**Causa:** Campos faltando no item
**Solução:** Todos os 3 campos são obrigatórios

```json
// Incorreto - falta "completed"
{ "id": "1", "text": "Tarefa" }

// Correto
{ "id": "1", "text": "Tarefa", "completed": false }
```

---

## 20. Referência Rápida

### Estrutura Mínima

```json
{
  "id": "ID_UNICO",
  "version": "1.0.0",
  "metadata": {
    "name": "NOME",
    "createdAt": TIMESTAMP,
    "lastModified": TIMESTAMP
  },
  "mode": "mindmap",
  "viewport": { "x": 500, "y": 300, "zoom": 1 },
  "nodes": [],
  "edges": []
}
```

### Nó Mínimo

```json
{
  "id": "ID",
  "type": "mindmap_node",
  "label": "TEXTO",
  "position": { "x": 0, "y": 0 },
  "width": 256,
  "height": 100,
  "inputs": 0,
  "outputs": 0
}
```

### Edge Mínima

```json
{
  "id": "ID",
  "source": "ID_ORIGEM",
  "sourceHandle": 0,
  "target": "ID_DESTINO",
  "targetHandle": 0
}
```

### Shapes

`standard` | `square` | `pill` | `soft` | `message` | `window` | `leaf_r` | `leaf_l` | `tech` | `bracket`

### HandleSides

`top` | `bottom` | `left` | `right`

### Status

`idle` | `running` | `success` | `error`

### Cores Padrão

| Nome | Hex |
|------|-----|
| Indigo | `#6366f1` |
| Verde | `#22c55e` |
| Vermelho | `#ef4444` |
| Azul | `#3b82f6` |
| Amarelo | `#eab308` |
| Roxo | `#a855f7` |
| Rosa | `#ec4899` |
| Laranja | `#f97316` |
| Ciano | `#06b6d4` |
| Cinza | `#6b7280` |

---

## Changelog

- **v1.0.0** - Documentação inicial completa
