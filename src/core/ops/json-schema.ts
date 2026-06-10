/**
 * JSON Schema (escrito à mão) do response_format estrito enviado ao OpenRouter.
 *
 * Mantido separado do zod de propósito: o modo strict exige todas as chaves em
 * `required` com opcionais expressos como nullable, e as operações são um objeto
 * "achatado" (op como enum + união de todos os campos) em vez de anyOf —
 * maximiza compatibilidade entre provedores. A discriminação real fica com o
 * zod em runtime (schema.ts), que ignora os nulls via stripNulls.
 *
 * `message` vem PRIMEIRO no schema para streamar primeiro (exibição ao vivo).
 */

const SOURCE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    url: { type: 'string' },
  },
  required: ['title', 'url'],
  additionalProperties: false,
} as const;

const OPERATION_SCHEMA = {
  type: 'object',
  properties: {
    op: {
      type: 'string',
      enum: [
        'add_node',
        'add_edge',
        'update_node',
        'suggest_node',
        'set_status',
        'set_mastery',
        'add_source',
        'delete_node',
        'delete_edge',
        'rename_node',
        'move_node',
      ],
      description: 'Tipo da operação de patch no grafo',
    },
    id: { type: ['string', 'null'], description: 'Id do nó alvo (slug, ex.: n-ciclo-de-calvin)' },
    label: { type: ['string', 'null'], description: 'Rótulo curto do nó (até ~6 palavras)' },
    summary: { type: ['string', 'null'], description: 'Resumo de 1 linha exibido no nó' },
    detail: { type: ['string', 'null'], description: 'Conteúdo completo em markdown' },
    appendDetail: { type: ['string', 'null'], description: 'Texto a acrescentar ao detail existente (update_node)' },
    parentId: { type: ['string', 'null'], description: 'Id do nó pai (cria aresta de hierarquia)' },
    newParentId: { type: ['string', 'null'], description: 'Novo pai (move_node)' },
    edgeLabel: { type: ['string', 'null'], description: 'Rótulo da aresta de hierarquia implícita (add_node)' },
    status: { type: ['string', 'null'], enum: ['new', 'learning', 'mastered', null], description: 'Status do nó' },
    mastery: { type: ['number', 'null'], description: 'Domínio 0..1 (set_mastery)' },
    reason: { type: ['string', 'null'], description: 'Por que este conceito é uma lacuna (suggest_node)' },
    source: { type: ['string', 'null'], description: 'Id do nó de origem (add_edge/delete_edge)' },
    target: { type: ['string', 'null'], description: 'Id do nó de destino (add_edge/delete_edge)' },
    kind: { type: ['string', 'null'], enum: ['hierarchy', 'crosslink', null], description: 'Tipo da aresta' },
    nodeId: { type: ['string', 'null'], description: 'Id do nó (add_source)' },
    title: { type: ['string', 'null'], description: 'Título da fonte (add_source)' },
    url: { type: ['string', 'null'], description: 'URL da fonte (add_source)' },
    sources: {
      type: ['array', 'null'],
      items: SOURCE_SCHEMA,
      description: 'Fontes consultadas sobre o conceito',
    },
  },
  required: [
    'op',
    'id',
    'label',
    'summary',
    'detail',
    'appendDetail',
    'parentId',
    'newParentId',
    'edgeLabel',
    'status',
    'mastery',
    'reason',
    'source',
    'target',
    'kind',
    'nodeId',
    'title',
    'url',
    'sources',
  ],
  additionalProperties: false,
} as const;

export const TUTOR_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    message: {
      type: 'string',
      description:
        'Resposta conversacional em markdown, em português brasileiro. Vem ANTES das operações.',
    },
    operations: {
      type: 'array',
      items: OPERATION_SCHEMA,
      description: 'Patch do grafo: lista de operações (pode ser vazia)',
    },
  },
  required: ['message', 'operations'],
  additionalProperties: false,
} as const;

export const TUTOR_RESPONSE_FORMAT = {
  type: 'json_schema',
  json_schema: {
    name: 'tutor_response',
    strict: true,
    schema: TUTOR_RESPONSE_JSON_SCHEMA,
  },
} as const;

/** Quiz gerado por nó (chamada não-streaming, sem busca). */
export const QUIZ_JSON_SCHEMA = {
  type: 'object',
  properties: {
    question: { type: 'string', description: 'Pergunta de recall ativo, sem revelar a resposta' },
    idealAnswer: { type: 'string', description: 'Resposta ideal resumida' },
    hint: { type: ['string', 'null'], description: 'Dica opcional' },
  },
  required: ['question', 'idealAnswer', 'hint'],
  additionalProperties: false,
} as const;

export const QUIZ_RESPONSE_FORMAT = {
  type: 'json_schema',
  json_schema: {
    name: 'quiz_item',
    strict: true,
    schema: QUIZ_JSON_SCHEMA,
  },
} as const;
