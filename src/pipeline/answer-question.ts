import { randomUUID } from "node:crypto";
import { llm } from "../llm/llm.js";
import { pool } from "../search/dense.js";
import { Classification, classifyQuery } from "../routing/classify-query.js";
import { strategyFor } from "../routing/strategies.js";
import { AnswerMode, RerankUsage, Route } from "../routing/types.js";
import { currentTokens, phase, record, withTrace } from "../tracing/tracer.js";
import { Hit } from "../types/common.types.js";

const STORE_PROMPT =
  "You are the customer assistant of Vitalcore, an online sports nutrition store.";

const REFUSAL =
  "Lo siento, solo puedo ayudarte con temas de la tienda Vitalcore: productos, pedidos, envíos, devoluciones y pagos. ¿Te puedo ayudar con algo de eso?";

function formatContext(hits: Hit[]): string {
  return hits.map((h, i) => `[${i + 1}] ${h.title}\n${h.text}`).join("\n\n");
}

/** Respuesta con el contexto recuperado: solo puede usar esos documentos. */
async function grounded(question: string, hits: Hit[]): Promise<string> {
  const system = [
    STORE_PROMPT,
    "Use ONLY the context provided. Do not use outside knowledge.",
    "If the context does not contain the answer, say you do not have that information.",
    "Answer in the customer's language, concisely.",
  ].join(" ");
  const user = `Context:\n${formatContext(hits)}\n\nQuestion: ${question}`;
  const { text } = await llm(system, user, { name: "generate" });
  return text.trim();
}

/** Respuesta directa, sin documentos: saludos y preguntas generales sobre el asistente. */
async function chat(question: string): Promise<string> {
  const system = [
    STORE_PROMPT,
    "Reply briefly and kindly to greetings and general questions about what you can do (products, orders, shipping, returns, payments, loyalty club).",
    "You have no documents in this turn: do not state prices, stock, policies or any store data.",
    "Answer in the customer's language.",
  ].join(" ");
  const { text } = await llm(system, question, { name: "generate" });
  return text.trim();
}

/** Cómo se genera la respuesta según el modo de la ruta: el pipeline no mira nombres de ruta. */
const ANSWERERS: Record<
  AnswerMode,
  (q: string, hits: Hit[]) => Promise<string>
> = {
  grounded,
  chat: (q) => chat(q),
  refuse: async () => REFUSAL, // sin llamada al modelo
};

/** Fase "documentos indexados": cuántos chunks hay en el índice. Solo se ejecuta si la ruta busca. */
function countIndexed(): Promise<number> {
  return phase(
    "indexed documents",
    {},
    async () => {
      const { rows } = await pool.query("SELECT count(*) FROM chunks");
      return Number(rows[0].count);
    },
    (count) => ({ documents: count }),
  );
}

export type StepTokens = {
  classifier: number;
  rewrite: number;
  generation: number;
  total: number;
};

export type Answer = {
  answer: string;
  route: Route;
  reason: string;
  /** true si el clasificador falló y se usó la ruta de reserva. */
  fallback: boolean;
  /** Ids de los documentos usados como contexto (vacío si la ruta no busca). */
  ids: string[];
  tokens: StepTokens;
  /** Uso del modelo de reranking (no da tokens: search units y latencia). */
  rerank: RerankUsage;
  latencyMs: number;
  sessionId: string;
  traceId: string;
};

/**
 * Clasifica la pregunta, ejecuta la estrategia de su ruta y responde.
 * Cada ejecución abre una traza en Langfuse con su session_id (por defecto, uno nuevo).
 * Con `forceRoute` se salta el clasificador y usa esa ruta (para medir el coste de no usar router).
 */
export async function answerQuestion(
  question: string,
  sessionId: string = randomUUID(),
  forceRoute?: Route,
): Promise<Answer> {
  const startMs = Date.now();
  const {
    result,
    tokens: total,
    traceId,
  } = await withTrace(
    {
      name: "answer",
      sessionId,
      input: { question },
      summarize: (r) => ({ route: r.route, ids: r.ids, answer: r.answer }),
    },
    async () => {
      const classification: Classification = forceRoute
        ? {
            strategy: forceRoute,
            reason: "Forced route (no router).",
            fallback: false,
            tokens: 0,
          }
        : await classifyQuery(question);
      const strategy = strategyFor(classification.strategy);

      // Deja en la traza qué ruta se eligió y si busca: con search=false no habrá
      // ninguna fase de base de datos ni de embeddings después de este span.
      record({
        name: "route",
        input: { question },
        output: {
          route: classification.strategy,
          reason: classification.reason,
          fallback: classification.fallback,
          search: strategy.config.search,
        },
        startMs: Date.now(),
      });

      if (strategy.config.search) await countIndexed();
      const { hits, tokens: steps, rerank } = await strategy.run(question);

      const beforeGeneration = currentTokens();
      const answer = await ANSWERERS[strategy.config.answer](question, hits);
      const generation = currentTokens() - beforeGeneration;

      return {
        answer,
        route: classification.strategy,
        reason: classification.reason,
        fallback: classification.fallback,
        ids: hits.map((h) => h.id),
        steps: { classifier: classification.tokens, ...steps, generation },
        rerank,
      };
    },
  );

  const { steps, ...rest } = result;
  return {
    ...rest,
    tokens: { ...steps, total },
    latencyMs: Date.now() - startMs,
    sessionId,
    traceId,
  };
}
