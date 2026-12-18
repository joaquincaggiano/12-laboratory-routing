import { llm } from "../llm/llm.js";
import { record } from "../tracing/tracer.js";
import { isRoute, ROUTES, Route } from "./types.js";

/** Ruta de reserva cuando la respuesta del clasificador no se puede usar. */
export const FALLBACK_ROUTE: Route = "factual";

const CLASSIFICATION_SCHEMA = {
  name: "classification",
  schema: {
    type: "object",
    properties: {
      strategy: { type: "string", enum: [...ROUTES] },
      reason: { type: "string" },
    },
    required: ["strategy", "reason"],
    additionalProperties: false,
  },
};

const SYSTEM_PROMPT = `You are the query router of Vitalcore, an online sports nutrition store (protein, creatine, pre-workout, vitamins). The knowledge base contains product sheets with SKU codes, prices and stock, shipping, returns, warranty, payments, loyalty club and supplier information.

Your only job is to choose the retrieval strategy for the customer's message. Do NOT answer it. Pick exactly one route:

- factual: the answer is in one document and the question is clear and self-contained, even if it opens with a greeting or politeness. Examples: "¿Cuál es la dosis diaria recomendada de la creatina Kreator Mono 500?", "Buenas, ¿en cuánto tiempo me devuelven el dinero de una devolución?"
- lookup: the message contains an exact code, order number or specific date that must be matched literally, even if the tone is informal. Example: "¿Cuánto stock hay del SKU-WHY-ISO1V?"
- comparative: it compares products or options, asks which product fits the customer best or asks for a recommendation among several products, or needs precise figures from several places. Examples: "¿Qué diferencia hay entre IronWhey Isolate y VeganPower en precio?", "¿Qué pre-entreno me conviene si no tolero bien la cafeína?"
- vague: the message cannot be understood without more context: it is very short or colloquial, or it refers to something unstated ("mi pedido", "eso") with no clear topic. It must be rewritten before searching. Do NOT use it just because the answer might depend on details. Example: "tarda mucho mi pedido"
- conversational: a greeting or general question about the assistant that needs no documents. Example: "Hola, buenos días"
- out_of_domain: unrelated to the store. Example: "¿Quién ganó el Mundial de 2022?"

Give a short reason (one sentence) explaining why you chose that route.`;

export type Classification = {
  strategy: Route;
  reason: string;
  /** true si hubo que usar la ruta de reserva. */
  fallback: boolean;
  /** Tokens del clasificador (entrada + salida). */
  tokens: number;
};

/**
 * Decide qué ruta de RAG aplicar a la pregunta. Solo clasifica, no responde.
 * Si la respuesta no se puede leer o la ruta no existe, usa FALLBACK_ROUTE
 * y deja constancia del fallo en la traza.
 */
export async function classifyQuery(question: string): Promise<Classification> {
  const { text, usage } = await llm(SYSTEM_PROMPT, `Message: ${question}`, {
    name: "classify",
    jsonSchema: CLASSIFICATION_SCHEMA,
  });
  const tokens = usage.inputTokens + usage.outputTokens;

  try {
    // Algunos modelos envuelven el JSON en un bloque ```json: se quita antes de leerlo.
    const parsed = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    if (!isRoute(parsed.strategy)) {
      throw new Error(`unknown route "${parsed.strategy}"`);
    }
    return {
      strategy: parsed.strategy,
      reason: String(parsed.reason ?? ""),
      fallback: false,
      tokens,
    };
  } catch (error) {
    record({
      name: "classify fallback",
      input: { question },
      output: { raw: text, usedRoute: FALLBACK_ROUTE },
      startMs: Date.now(),
      error: `classifier_failure: ${String(error)}`,
    });
    return {
      strategy: FALLBACK_ROUTE,
      reason: "Classifier failure; using fallback route.",
      fallback: true,
      tokens,
    };
  }
}
