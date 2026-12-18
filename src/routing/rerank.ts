import { llm } from "../llm/llm.js";
import { record } from "../tracing/tracer.js";
import { Hit } from "../types/common.types.js";

const SCORES_SCHEMA = {
  name: "relevance_scores",
  schema: {
    type: "object",
    properties: {
      scores: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "integer" },
            score: { type: "number" },
          },
          required: ["id", "score"],
          additionalProperties: false,
        },
      },
    },
    required: ["scores"],
    additionalProperties: false,
  },
};

function formatCandidates(candidates: Hit[]): string {
  return candidates.map((h, i) => `${i + 1}. ${h.title}: ${h.text}`).join("\n");
}

/**
 * Re-ranking con el modelo como juez de relevancia: puntúa de 0 a 10 cada candidato
 * (numerados desde 1) y devuelve los topN con más puntuación. El score del Hit pasa a
 * ser la puntuación del juez. Si la respuesta no se puede leer, conserva el orden original.
 */
export async function rerank(
  question: string,
  candidates: Hit[],
  topN: number,
): Promise<Hit[]> {
  if (candidates.length === 0) return [];

  const system = [
    "You are a relevance judge for the knowledge base of an online sports nutrition store.",
    "Given a customer question and numbered candidate documents, score each document from 0 (irrelevant) to 10 (contains exactly the information needed to answer).",
    "Be strict: documents that only mention the topic in passing deserve a low score.",
    "Return one score for every candidate, using its number as id.",
  ].join(" ");
  const user = `Question: ${question}\n\nCandidates:\n${formatCandidates(candidates)}`;

  const { text } = await llm(system, user, {
    name: "rerank",
    jsonSchema: SCORES_SCHEMA,
  });

  const scores = parseScores(text, candidates.length);
  if (!scores) {
    record({
      name: "rerank fallback",
      output: "unreadable scores, original order kept",
      startMs: Date.now(),
      error: "rerank_parse_failure",
    });
    return candidates.slice(0, topN);
  }

  return candidates
    .map((hit, i) => ({ hit, score: scores.get(i + 1) ?? 0, pos: i }))
    .sort((a, b) => b.score - a.score || a.pos - b.pos) // empate: gana el orden original
    .slice(0, topN)
    .map(({ hit, score }) => ({ ...hit, score }));
}

function parseScores(text: string, count: number): Map<number, number> | null {
  try {
    const json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    const map = new Map<number, number>();
    for (const { id, score } of json.scores) {
      if (
        Number.isInteger(id) &&
        id >= 1 &&
        id <= count &&
        Number.isFinite(score)
      ) {
        map.set(id, Math.min(10, Math.max(0, score)));
      }
    }
    return map.size > 0 ? map : null;
  } catch {
    return null;
  }
}
