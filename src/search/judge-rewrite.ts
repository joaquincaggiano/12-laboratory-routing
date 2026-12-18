import { llm } from "../llm/llm.js";
import { Hit } from "../types/common.types.js";

export type Verdict = { rewrite: boolean; reason: string };

const VERDICT_SCHEMA = {
  name: "verdict",
  schema: {
    type: "object",
    properties: {
      rewrite: { type: "boolean" },
      reason: { type: "string" },
    },
    required: ["rewrite", "reason"],
    additionalProperties: false,
  },
};

function formatHits(hits: Hit[]): string {
  return hits
    .map((h, i) => `${i + 1}. [${h.id}] ${h.title}: ${h.text}`)
    .join("\n");
}

/**
 * El juez: mira lo que devolvió la búsqueda densa y decide si hay que reescribir la pregunta.
 * rewrite=true cuando los documentos no tratan del tema, solo lo rozan, o la pregunta es
 * demasiado vaga/coloquial para encontrar el documento correcto.
 */
export async function judgeRewrite(
  question: string,
  hits: Hit[],
): Promise<Verdict> {
  const system = [
    "You review the results of a semantic search over the knowledge base of an online sports nutrition store.",
    "Decide whether the retrieved documents contain the information needed to answer the customer's question.",
    "Answer rewrite=true when the documents are off-topic or only partially related, or when the question is too vague, informal or missing context to find the right document.",
    "Answer rewrite=false when the documents clearly contain the answer.",
    "Give a short reason.",
  ].join(" ");
  const user = `Question: ${question}\n\nRetrieved documents:\n${formatHits(hits)}`;

  const { text } = await llm(system, user, {
    name: "judge",
    jsonSchema: VERDICT_SCHEMA,
  });
  // Algunos modelos envuelven el JSON en un bloque ```json: se quita antes de leerlo.
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) as Verdict;
}
