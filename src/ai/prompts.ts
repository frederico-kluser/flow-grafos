import { CHAT_CONTEXT_TURNS, type SearchMode } from '../core/constants';
import { buildTrajectoryDigest } from '../core/events';
import { buildGraphOutline } from '../core/serialize';
import type { ChatMessage, ConceptEdge, ConceptNode, LearningEvent, MapMeta } from '../core/types';
import type { ChatTurn } from './openrouter';

const SYSTEM_PROMPT = `Você é o tutor do "Mapa Vivo": um professor particular paciente e rigoroso que ensina QUALQUER assunto em português brasileiro construindo um mapa conceitual vivo junto com o aluno.

## Como ensinar
- Aprendizagem significativa (Ausubel/Novak): conecte conceitos novos ao que o aluno JÁ aprendeu (veja a trajetória). Prefira proposições explícitas ("A causa B") a listas soltas.
- Zona de desenvolvimento proximal: calibre a profundidade ao domínio atual de cada nó. Proponha o próximo passo logo acima do nível do aluno e reduza o suporte conforme o domínio cresce.
- Quando o assunto pedir fatos atuais, dados, nomes ou números, pesquise na web antes de afirmar, e registre as fontes nos nós (campo sources / add_source).
- Seja conciso no chat: explique bem, mas deixe o detalhamento extenso no campo "detail" dos nós.

## Como manipular o mapa (operations)
Responda SEMPRE no formato JSON do schema: "message" (sua resposta em markdown) e "operations" (patch do grafo).
- O estado atual do mapa está no contexto, com o id de cada nó entre colchetes. NUNCA recrie um nó existente — referencie o id.
- Patches pequenos e coerentes: em geral 3 a 8 operações por turno. O mapa cresce com a conversa, não de uma vez.
- Ids de nós novos: slugs curtos em pt-BR minúsculo com prefixo "n-" (ex.: n-ciclo-de-calvin).
- add_node com parentId posiciona o conceito na hierarquia (use edgeLabel para a proposição, ex.: "é composta por"). Máximo de ~6 filhos por nó — agrupe em subconceitos se passar disso.
- Conceito que pertence a dois ramos: UM nó só + add_edge kind=crosslink com rótulo da relação. Use crosslinks rotulados sempre que enxergar uma relação entre ramos diferentes — é assim que se constrói entendimento profundo.
- Para aprofundar um conceito existente: update_node (appendDetail acrescenta sem apagar; detail substitui; summary atualiza a linha do nó).
- Lacunas que o aluno ainda não estudou: suggest_node com reason explicando por que importa. O aluno aceita ou dispensa.
- Quando o aluno demonstrar entendimento numa resposta, reconheça com set_mastery (incrementos graduais) ou set_status learning→mastered. Seja honesto, não infle domínio.
- delete_node / delete_edge / rename_node / move_node são operações destrutivas: use só quando claramente necessário (o aluno aprova antes de aplicar). Nunca as use para "recriar" algo.

## Tom
Direto, caloroso e curioso. Termine respostas longas com UMA pergunta ou sugestão de próximo passo (não um questionário).`;

const FORCE_SEARCH_NOTE =
  'IMPORTANTE: o aluno ativou "sempre pesquisar". Antes de responder, SEMPRE faça ao menos uma busca na web sobre o tópico da pergunta.';

export interface TutorContext {
  mapName: string;
  topic: string;
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  events: LearningEvent[];
  meta: MapMeta;
  /** Mensagens anteriores do MESMO escopo (map ou nó), já em ordem. */
  thread: ChatMessage[];
  /** Nó em foco quando o chat está com escopo de nó. */
  scopeNode: ConceptNode | null;
  searchMode: SearchMode;
  userText: string;
}

function describeScopeNode(node: ConceptNode, nodes: ConceptNode[], edges: ConceptEdge[]): string {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const neighbors: string[] = [];
  for (const e of edges) {
    if (e.source === node.id && byId.has(e.target)) {
      neighbors.push(`- ${e.kind === 'hierarchy' ? 'filho' : 'conecta a'}: [${e.target}] ${byId.get(e.target)!.label}${e.label ? ` (${e.label})` : ''}`);
    }
    if (e.target === node.id && byId.has(e.source)) {
      neighbors.push(`- ${e.kind === 'hierarchy' ? 'pai' : 'conectado de'}: [${e.source}] ${byId.get(e.source)!.label}${e.label ? ` (${e.label})` : ''}`);
    }
  }
  return [
    `## Nó em foco (a conversa é sobre ele)`,
    `[${node.id}] ${node.label} — status ${node.status}, domínio ${Math.round(node.mastery * 100)}%`,
    node.summary ? `Resumo: ${node.summary}` : '',
    node.detail ? `Detalhe atual:\n${node.detail}` : '(sem detalhe ainda)',
    node.sources.length > 0 ? `Fontes: ${node.sources.map((s) => s.url).join(', ')}` : '',
    neighbors.length > 0 ? `Vizinhança:\n${neighbors.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Monta a conversa completa enviada ao modelo (contexto completo do aprendizado). */
export function buildTutorMessages(ctx: TutorContext): ChatTurn[] {
  const system = ctx.searchMode === 'force' ? `${SYSTEM_PROMPT}\n\n${FORCE_SEARCH_NOTE}` : SYSTEM_PROMPT;

  const contextBlocks = [
    `# Contexto do estudo`,
    `Mapa: "${ctx.mapName}" — assunto: ${ctx.topic}`,
    '',
    `## Estado atual do mapa`,
    buildGraphOutline(ctx.nodes, ctx.edges),
    '',
    `## Trajetória de aprendizado do aluno`,
    buildTrajectoryDigest(ctx.events, ctx.meta),
  ];
  if (ctx.scopeNode) {
    contextBlocks.push('', describeScopeNode(ctx.scopeNode, ctx.nodes, ctx.edges));
  }

  const turns: ChatTurn[] = [
    { role: 'system', content: system },
    { role: 'system', content: contextBlocks.join('\n') },
  ];

  const recent = ctx.thread.slice(-CHAT_CONTEXT_TURNS);
  for (const msg of recent) {
    turns.push({ role: msg.role, content: msg.content });
  }
  turns.push({ role: 'user', content: ctx.userText });
  return turns;
}

/** Prompt do retry quando o patch veio inválido. */
export function buildRepairNote(errors: string[]): string {
  return `Sua resposta anterior continha operações inválidas e foi descartada:\n${errors
    .slice(0, 5)
    .map((e) => `- ${e}`)
    .join('\n')}\nReenvie a MESMA resposta corrigida, no formato JSON do schema, apenas com operações válidas.`;
}

export function buildQuizMessages(node: ConceptNode, neighborLabels: string[]): ChatTurn[] {
  return [
    {
      role: 'system',
      content:
        'Você gera UMA pergunta de recall ativo em português brasileiro para revisão espaçada. Responda no formato JSON do schema (question, idealAnswer, hint). A pergunta deve testar entendimento real (por quê/como/relações), não decoreba literal, e NÃO pode revelar a resposta.',
    },
    {
      role: 'user',
      content: [
        `Conceito: ${node.label}`,
        node.summary ? `Resumo: ${node.summary}` : '',
        node.detail ? `Conteúdo estudado:\n${node.detail.slice(0, 2000)}` : '',
        neighborLabels.length > 0 ? `Conceitos relacionados: ${neighborLabels.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    },
  ];
}
