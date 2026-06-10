import { create } from 'zustand';
import { TUTOR_RESPONSE_FORMAT } from '../core/ops/json-schema';
import { classifyOps } from '../core/ops/classify';
import { parseOperations, TutorResponseSchema, type GraphOp } from '../core/ops/schema';
import { extractFirstJsonObject, extractMessageFromPartialJson } from '../core/partial-json';
import { generateId } from '../core/id';
import type { ChatMessage } from '../core/types';
import * as repo from '../db/repo';
import { buildRepairNote, buildTutorMessages } from '../ai/prompts';
import { completeJson, OpenRouterError, streamChat, type ChatTurn } from '../ai/openrouter';
import { useMapStore } from './useMapStore';
import { useSettingsStore } from './useSettingsStore';

interface ChatState {
  /** Mensagens do mapa atual (todos os escopos; filtradas por seletor). */
  messages: ChatMessage[];
  scopeNodeId: string | null;
  streamingMessageId: string | null;
  loadForMap: (mapId: string) => Promise<void>;
  reset: () => void;
  setScope: (nodeId: string | null) => void;
  sendMessage: (text: string) => Promise<void>;
  cancelStream: () => void;
  approveProposal: (messageId: string) => void;
  rejectProposal: (messageId: string) => void;
}

let abortController: AbortController | null = null;

function parseTutorResponse(raw: string): { message: string; rawOps: unknown[] } | null {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = extractFirstJsonObject(raw);
  }
  if (parsed === null) return null;
  const result = TutorResponseSchema.safeParse(parsed);
  if (!result.success) return null;
  return { message: result.data.message, rawOps: result.data.operations };
}

export const useChatStore = create<ChatState>((set, get) => {
  const updateMessage = (id: string, patch: Partial<ChatMessage>) => {
    set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
  };

  const finalizeMessage = (id: string, patch: Partial<ChatMessage>) => {
    updateMessage(id, patch);
    const msg = get().messages.find((m) => m.id === id);
    if (msg) void repo.putMessage(msg);
  };

  return {
    messages: [],
    scopeNodeId: null,
    streamingMessageId: null,

    loadForMap: async (mapId) => {
      const messages = await repo.loadMessages(mapId);
      set({ messages, scopeNodeId: null, streamingMessageId: null });
    },

    reset: () => {
      abortController?.abort();
      abortController = null;
      set({ messages: [], scopeNodeId: null, streamingMessageId: null });
    },

    setScope: (nodeId) => set({ scopeNodeId: nodeId }),

    sendMessage: async (text) => {
      const trimmed = text.trim();
      if (!trimmed || get().streamingMessageId) return;

      const settings = useSettingsStore.getState();
      if (!settings.apiKey) {
        settings.openSettings();
        return;
      }
      const map = useMapStore.getState();
      if (!map.mapId) return;

      const scope = get().scopeNodeId ?? 'map';
      const now = Date.now();

      const userMsg: ChatMessage = {
        id: generateId(),
        mapId: map.mapId,
        scope,
        ts: now,
        role: 'user',
        content: trimmed,
        status: 'done',
      };
      const assistantMsg: ChatMessage = {
        id: generateId(),
        mapId: map.mapId,
        scope,
        ts: now + 1,
        role: 'assistant',
        content: '',
        status: 'streaming',
      };
      set((s) => ({
        messages: [...s.messages, userMsg, assistantMsg],
        streamingMessageId: assistantMsg.id,
      }));
      void repo.putMessage(userMsg);
      map.logEvent('chat.user', { text: trimmed.slice(0, 200), scope });

      const thread = get().messages.filter(
        (m) => m.scope === scope && m.status === 'done' && m.id !== userMsg.id,
      );
      const scopeNode = scope === 'map' ? null : (map.nodes.find((n) => n.id === scope) ?? null);
      const turns = buildTutorMessages({
        mapName: map.mapName,
        topic: map.topic,
        nodes: map.nodes,
        edges: map.edges,
        events: map.events,
        meta: map.meta,
        thread,
        scopeNode,
        searchMode: settings.searchMode,
        userText: trimmed,
      });

      abortController = new AbortController();
      let raw = '';
      let citations = [] as ChatMessage['citations'];
      let aborted = false;

      try {
        const result = await streamChat({
          apiKey: settings.apiKey,
          model: settings.modelId,
          messages: turns,
          searchMode: settings.searchMode,
          responseFormat: TUTOR_RESPONSE_FORMAT,
          signal: abortController.signal,
          onRaw: (acc) => {
            raw = acc;
            updateMessage(assistantMsg.id, { content: extractMessageFromPartialJson(acc) });
          },
          onCitations: (c) => {
            citations = c;
            updateMessage(assistantMsg.id, { citations: c });
          },
        });
        raw = result.raw;
        citations = result.citations;
      } catch (err) {
        if (err instanceof OpenRouterError && err.kind === 'abort') {
          aborted = true;
        } else {
          const message = err instanceof OpenRouterError ? err.message : 'Erro inesperado ao chamar o modelo.';
          if (err instanceof OpenRouterError && err.kind === 'auth') {
            useSettingsStore.getState().openSettings();
          }
          finalizeMessage(assistantMsg.id, { content: message, status: 'error' });
          set({ streamingMessageId: null });
          abortController = null;
          return;
        }
      }
      abortController = null;

      if (aborted) {
        // mantém o texto que chegou; descarta operações
        finalizeMessage(assistantMsg.id, {
          content: extractMessageFromPartialJson(raw) || '(geração cancelada)',
          status: 'done',
        });
        set({ streamingMessageId: null });
        return;
      }

      // ---- parse + retry com healing ----
      let parsed = parseTutorResponse(raw);
      if (!parsed) {
        try {
          const healed = await completeJson({
            apiKey: settings.apiKey,
            model: settings.modelId,
            messages: turns,
            responseFormat: TUTOR_RESPONSE_FORMAT,
            searchMode: 'off',
            heal: true,
          });
          parsed = parseTutorResponse(healed.content);
        } catch {
          /* healing falhou — cai no fallback abaixo */
        }
      }
      if (!parsed) {
        // último recurso: trata o texto cru como mensagem sem patch
        finalizeMessage(assistantMsg.id, {
          content: raw || '(resposta vazia)',
          citations,
          status: 'done',
          opsSkipped: 0,
        });
        set({ streamingMessageId: null });
        return;
      }

      let { ops, errors } = parseOperations(parsed.rawOps);

      // todas as operações inválidas → um pedido de correção (não-streaming)
      if (ops.length === 0 && parsed.rawOps.length > 0 && errors.length > 0) {
        try {
          const repairTurns: ChatTurn[] = [
            ...turns,
            { role: 'assistant', content: JSON.stringify({ message: parsed.message, operations: parsed.rawOps }) },
            { role: 'user', content: buildRepairNote(errors) },
          ];
          const repaired = await completeJson({
            apiKey: settings.apiKey,
            model: settings.modelId,
            messages: repairTurns,
            responseFormat: TUTOR_RESPONSE_FORMAT,
            searchMode: 'off',
            heal: true,
          });
          const reparsed = parseTutorResponse(repaired.content);
          if (reparsed) {
            const second = parseOperations(reparsed.rawOps);
            if (second.ops.length > 0) {
              parsed = { message: parsed.message, rawOps: reparsed.rawOps };
              ops = second.ops;
              errors = second.errors;
            }
          }
        } catch {
          /* segue com zero ops */
        }
      }

      const { additive, destructive } = classifyOps(ops);
      let applied = 0;
      if (additive.length > 0) {
        const result = useMapStore.getState().applyPatch(additive, 'ai');
        applied = result.applied.length;
        errors = [...errors, ...result.errors];
      }

      finalizeMessage(assistantMsg.id, {
        content: parsed.message || '(sem mensagem)',
        citations,
        status: 'done',
        opsApplied: applied,
        opsSkipped: errors.length,
        ...(destructive.length > 0
          ? { proposal: { id: generateId(), ops: destructive, status: 'pending' as const } }
          : {}),
      });
      useMapStore.getState().logEvent('chat.assistant', { scope });
      set({ streamingMessageId: null });
    },

    cancelStream: () => {
      abortController?.abort();
    },

    approveProposal: (messageId) => {
      const msg = get().messages.find((m) => m.id === messageId);
      if (!msg?.proposal || msg.proposal.status !== 'pending') return;
      const ops = msg.proposal.ops as GraphOp[];
      useMapStore.getState().applyPatch(ops, 'proposal');
      useMapStore.getState().logEvent('proposal.approved', { count: ops.length });
      const updated = { ...msg, proposal: { ...msg.proposal, status: 'approved' as const } };
      set((s) => ({ messages: s.messages.map((m) => (m.id === messageId ? updated : m)) }));
      void repo.putMessage(updated);
    },

    rejectProposal: (messageId) => {
      const msg = get().messages.find((m) => m.id === messageId);
      if (!msg?.proposal || msg.proposal.status !== 'pending') return;
      useMapStore.getState().logEvent('proposal.rejected', { count: msg.proposal.ops.length });
      const updated = { ...msg, proposal: { ...msg.proposal, status: 'rejected' as const } };
      set((s) => ({ messages: s.messages.map((m) => (m.id === messageId ? updated : m)) }));
      void repo.putMessage(updated);
    },
  };
});
