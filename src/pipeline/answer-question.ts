import { randomUUID } from "node:crypto";
import { llm } from "../llm/llm.js";
import { denseSearch, pool } from "../search/dense.js";
import { expandQuery } from "../search/expand-query.js";
import { hybridSearch } from "../search/hybrid.js";
import { judgeRewrite } from "../search/judge-rewrite.js";
import { rewriteQuery } from "../search/rewrite-query.js";
import { fuse } from "../search/rrf.js";
import { phase, withTrace } from "../tracing/tracer.js";
import { Hit } from "../types/common.types.js";

export type Mode = "dense" | "rewrite" | "multiquery" | "hybrid";

const TOP_K = 3;
const K_PER_QUERY = 5;
const VARIANTS = 3;

async function retrieve(question: string, mode: Mode): Promise<Hit[]> {
  switch (mode) {
    case "dense":
      return denseSearch(question, TOP_K);

    case "rewrite": {
      const hits = await denseSearch(question, TOP_K);
      const verdict = await judgeRewrite(question, hits);
      if (!verdict.rewrite) return hits;
      return denseSearch(await rewriteQuery(question), TOP_K);
    }

    case "multiquery": {
      const variants = await expandQuery(question, VARIANTS);
      const queries = [question, ...variants];
      const lists = await Promise.all(
        queries.map((q) => denseSearch(q, K_PER_QUERY)),
      );
      return fuse(lists);
    }

    case "hybrid":
      return hybridSearch(question, TOP_K);
  }
}

function formatContext(hits: Hit[]): string {
  return hits.map((h, i) => `[${i + 1}] ${h.title}\n${h.text}`).join("\n\n");
}

async function generate(question: string, hits: Hit[]): Promise<string> {
  const system = [
    "You answer customer questions for an online sports nutrition store.",
    "Use ONLY the context provided. Do not use outside knowledge.",
    "If the context does not contain the answer, say you do not have that information.",
    "Answer in the customer's language, concisely.",
  ].join(" ");
  const user = `Context:\n${formatContext(hits)}\n\nQuestion: ${question}`;
  const { text } = await llm(system, user, { name: "generate" });
  return text.trim();
}

/** Fase "documentos indexados": cuántos chunks hay en el índice al ejecutar. */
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

export type Answer = {
  answer: string;
  hits: Hit[];
  /** Tokens totales de la ejecución (juez, reescritura/variantes, embeddings y generación). */
  tokens: number;
  latencyMs: number;
  sessionId: string;
  traceId: string;
};

/**
 * Busca con el modo elegido, se queda con el top-3 y responde solo con ese contexto.
 * Cada ejecución abre una traza en Langfuse con su session_id (por defecto, uno nuevo).
 */
export async function answerQuestion(
  question: string,
  mode: Mode,
  sessionId: string = randomUUID(),
): Promise<Answer> {
  const startMs = Date.now();
  const { result, tokens, traceId } = await withTrace(
    {
      name: `answer:${mode}`,
      sessionId,
      input: { question, mode },
      summarize: (r) => ({ answer: r.answer, hits: r.hits.map((h) => h.id) }),
    },
    async () => {
      await countIndexed();
      const hits = (await retrieve(question, mode)).slice(0, TOP_K);
      const answer = await generate(question, hits);
      return { answer, hits };
    },
  );
  return {
    ...result,
    tokens,
    latencyMs: Date.now() - startMs,
    sessionId,
    traceId,
  };
}
