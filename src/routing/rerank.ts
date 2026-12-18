import "dotenv/config";
import { MODEL_RERANK } from "../config/config.js";
import { phase, record } from "../tracing/tracer.js";
import { Hit } from "../types/common.types.js";
import { RerankUsage } from "./types.js";

type RerankResponse = {
  results: { index: number; relevance_score: number }[];
  meta?: { billed_units?: { search_units?: number } };
};

const MAX_RETRIES = 5;

/** POST /rerank con reintentos y espera creciente cuando el servicio limita la frecuencia (429). */
async function postWithRetry(
  payload: unknown,
): Promise<{ res: Response; retries: number }> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${process.env.OPENAI_BASE_URL}/rerank`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });
    if (res.status !== 429 || attempt >= MAX_RETRIES) {
      return { res, retries: attempt };
    }
    await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt));
  }
}

/**
 * Re-ranking con el modelo de reranking del curso (MODEL_RERANK, endpoint POST /rerank).
 * Recibe los candidatos completos y devuelve los topN con más relevancia. El score del Hit
 * pasa a ser el relevance_score del modelo (0-1). Este modelo no consume tokens de chat:
 * se factura en "search units". Si la llamada falla, conserva el orden original.
 */
export async function rerank(
  question: string,
  candidates: Hit[],
  topN: number,
): Promise<Hit[]> {
  return (await rerankWithUsage(question, candidates, topN)).hits;
}

/** Igual que rerank, pero devuelve también el uso: search units facturadas y latencia. */
export function rerankWithUsage(
  question: string,
  candidates: Hit[],
  topN: number,
): Promise<{ hits: Hit[] } & RerankUsage> {
  if (candidates.length === 0) {
    return Promise.resolve({
      hits: [],
      searchUnits: 0,
      latencyMs: 0,
      retries: 0,
      failed: false,
    });
  }
  const startMs = Date.now();
  let retries = 0;

  return phase(
    "rerank",
    {
      model: MODEL_RERANK,
      question,
      candidates: candidates.map((h) => h.id),
      topN,
    },
    async () => {
      try {
        const { res, retries: usedRetries } = await postWithRetry({
          model: MODEL_RERANK,
          query: question,
          documents: candidates.map((h) => `${h.title}\n${h.text}`),
          top_n: topN,
        });
        retries = usedRetries;
        const body = (await res.json()) as RerankResponse;

        const ranked = body.results
          .filter((r) => Number.isInteger(r.index) && candidates[r.index])
          .sort((a, b) => b.relevance_score - a.relevance_score)
          .slice(0, topN)
          .map((r) => ({ ...candidates[r.index], score: r.relevance_score }));
        if (ranked.length === 0) throw new Error("empty results");
        return {
          hits: ranked,
          searchUnits: body.meta?.billed_units?.search_units ?? 0,
          latencyMs: Date.now() - startMs,
          retries,
          failed: false,
        };
      } catch (error) {
        record({
          name: "rerank fallback",
          output: "rerank failed, original order kept",
          startMs: Date.now(),
          error: `rerank_failure: ${String(error)}`,
        });
        return {
          hits: candidates.slice(0, topN),
          searchUnits: 0,
          latencyMs: Date.now() - startMs,
          retries,
          failed: true,
        };
      }
    },
    (r) => ({
      hits: r.hits.map((h) => ({
        id: h.id,
        score: Number(h.score.toFixed(4)),
      })),
      searchUnits: r.searchUnits,
      latencyMs: r.latencyMs,
      retries: r.retries,
      failed: r.failed,
    }),
  );
}
