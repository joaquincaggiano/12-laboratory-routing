import { llm } from "../llm/llm.js";

/**
 * Reescribe una pregunta vaga o coloquial para que la búsqueda semántica
 * encuentre el documento correcto. No la responde: solo la reformula.
 */
export async function rewriteQuery(question: string): Promise<string> {
  const system = [
    "Rewrite the customer's question so a semantic (embedding) search finds the right document in the knowledge base of an online sports nutrition store.",
    "Keep the user's language. Make it explicit and self-contained: fix slang, typos and abbreviations, and name the topic (returns, refunds, warranty, payments, shipping, products...).",
    "Do not answer it. Return only the rewritten question.",
  ].join(" ");
  const user = `Question: ${question}`;

  const { text } = await llm(system, user, { name: "rewrite" });
  return text.trim();
}
