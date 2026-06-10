# 🌱 Mapa Vivo

**Um mapa mental que aprende com você.**

Converse com um tutor de IA que pesquisa na web ao vivo — e veja o mapa conceitual crescer e se reorganizar conforme a conversa. Clique em qualquer nó para conversar sobre aquele conceito com contexto completo. Toda a sua trajetória de aprendizado fica registrada e realimenta cada nova resposta: o tutor sabe o que você já dominou, o que está aprendendo e o que falta.

## O loop

1. **Você diz o que quer aprender** → a IA pesquisa na web, explica no chat e devolve um *patch* do grafo.
2. **O mapa cresce animado** — nós novos entram de forma escalonada, organizados em árvore (dagre), com conexões transversais rotuladas entre ramos.
3. **Clique em um nó** → painel com o conteúdo completo, fontes citadas, domínio e quiz. Duplo clique → chat com escopo daquele conceito.
4. **A trajetória persiste** — log de eventos append-only (criou, aprofundou, dominou, revisou…) entra no contexto de toda chamada, junto com o estado do mapa inteiro.
5. **A IA sugere lacunas** — nós "fantasma" que você aceita ou dispensa.
6. **Revisão espaçada (FSRS)** — conceitos em aprendizado entram no ciclo de revisão; quizzes gerados por IA; avalie De novo/Difícil/Bom/Fácil e o agendador reagenda.

## Decisões de design

- **Patches, nunca o grafo inteiro**: a IA responde `{message, operations[]}` via *structured outputs* (JSON Schema estrito). Operações inválidas são puladas individualmente; JSON malformado tem retry com o plugin de *response healing* do OpenRouter.
- **Modo híbrido de controle**: adições/enriquecimentos aplicam ao vivo (com undo por operações inversas); remoções/renomeações/reestruturações viram uma proposta no chat que você aprova ou rejeita.
- **Busca web nativa**: server tool `openrouter:web_search` — funciona com qualquer modelo, o modelo decide quando buscar (modos Auto/Sempre/Off), e as citações (`url_citation`) viram fontes nos nós.
- **Local-first**: tudo no IndexedDB do navegador (Dexie). Export/import de cada mapa em JSON. Sem backend, sem conta.
- **Multi-mapa**: um mapa por assunto, com troca rápida.

## Stack

React 19 · TypeScript (strict) · Vite 6 · [React Flow 12](https://reactflow.dev) · @dagrejs/dagre · Zustand · Dexie (IndexedDB) · [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) · Zod · Tailwind CSS v4 · [OpenRouter](https://openrouter.ai) (modelo padrão: `deepseek/deepseek-v4-pro`, trocável na barra superior)

## Rodando

```bash
npm install
npm run dev        # http://localhost:3000
npm run test       # vitest (domínio puro + loop de chat com SSE mockado)
npm run build      # tsc --noEmit && vite build
```

Na primeira execução, informe sua chave da OpenRouter (criada em [openrouter.ai/keys](https://openrouter.ai/keys), de preferência com limite de gasto). Ela fica somente no `localStorage` do seu navegador.

## Estrutura

```
src/
├── core/      # lógica pura testada: tipos, ops de patch (zod + JSON Schema),
│              # applyOps c/ inversas (undo), outline p/ contexto, trajetória,
│              # FSRS, layout dagre, parser de JSON parcial
├── ai/        # cliente OpenRouter (SSE), prompts do tutor, quiz, modelos
├── db/        # Dexie (projects/events/messages) + export/import
├── store/     # zustand: mapa (funil único de mutações), chat, configurações
├── canvas/    # React Flow: nó de conceito, arestas rotuladas, fit/animações
└── ui/        # TopBar, troca de mapas, picker de modelo, painéis Chat/Nó/Revisão
```

> Este repositório foi completamente remodelado a partir do antigo *FlowGraph Editor* (canvas SVG próprio + Gemini). O histórico do git preserva a versão anterior.
