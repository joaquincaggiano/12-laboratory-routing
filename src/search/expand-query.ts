import { llm } from "../llm/llm.js";

const QUERIES_SCHEMA = {
  name: "queries",
  schema: {
    type: "object",
    properties: {
      queries: { type: "array", items: { type: "string" } },
    },
    required: ["queries"],
    additionalProperties: false,
  },
};

/**
 * Multi-query: una sola consulta es un solo punto de vista, así que se piden n variantes
 * desde ángulos distintos. Devuelve solo las variantes (el pipeline añade la original).
 */
export async function expandQuery(question: string, n = 3): Promise<string[]> {
  const system = [
    `Generate ${n} different search queries for a semantic (embedding) search over the knowledge base of an online sports nutrition store.`,
    "Each query must look at the customer's question from a different angle: rephrase it with formal vocabulary, name the policy or topic it is about (returns, refunds, warranty, defective on arrival, payments, shipping, products...), or split a compound question into its parts.",
    "Keep the user's language. Do not answer the question.",
  ].join(" ");

  const { text } = await llm(system, question, {
    name: "expand",
    jsonSchema: QUERIES_SCHEMA,
  });
  const parsed = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) as {
    queries?: unknown;
  };

  return Array.isArray(parsed.queries)
    ? parsed.queries
        .filter((q): q is string => typeof q === "string")
        .slice(0, n)
    : [];
}
