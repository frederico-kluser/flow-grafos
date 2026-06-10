import { QUIZ_RESPONSE_FORMAT } from '../core/ops/json-schema';
import { stripNulls } from '../core/ops/schema';
import type { ConceptNode, QuizItem } from '../core/types';
import { completeJson } from './openrouter';
import { buildQuizMessages } from './prompts';

/** Fallback offline/sem chave: a revisão nunca bloqueia na API. */
function fallbackQuiz(node: ConceptNode): QuizItem {
  return {
    question: `Explique com suas palavras: **${node.label}**${node.summary ? ` (${node.summary})` : ''}`,
    idealAnswer: node.detail || node.summary || 'Compare com o que está registrado no nó.',
  };
}

export async function generateQuiz(
  node: ConceptNode,
  neighborLabels: string[],
  apiKey: string,
  model: string,
): Promise<QuizItem> {
  if (!apiKey) return fallbackQuiz(node);
  try {
    const { content } = await completeJson({
      apiKey,
      model,
      messages: buildQuizMessages(node, neighborLabels),
      responseFormat: QUIZ_RESPONSE_FORMAT,
      heal: true,
    });
    const parsed = stripNulls(JSON.parse(content)) as Partial<QuizItem>;
    if (parsed.question && parsed.idealAnswer) {
      return { question: parsed.question, idealAnswer: parsed.idealAnswer, hint: parsed.hint };
    }
    return fallbackQuiz(node);
  } catch {
    return fallbackQuiz(node);
  }
}
