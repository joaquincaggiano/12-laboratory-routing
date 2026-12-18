import { answerQuestion, Mode } from "../pipeline/answer-question.js";
import { flushTraces } from "../tracing/tracer.js";

// Uso: npm run preguntar -- "tu pregunta" [dense|rewrite|multiquery|hybrid]
const [question, mode = "hybrid"] = process.argv.slice(2);
const MODES = ["dense", "rewrite", "multiquery", "hybrid"];

if (!question || !MODES.includes(mode)) {
  console.error('Uso: npm run preguntar -- "pregunta" [dense|rewrite|multiquery|hybrid]');
  process.exit(1);
}

const r = await answerQuestion(question, mode as Mode);
console.log(`Modo: ${mode}`);
console.log(`Top-3: ${r.hits.map((h) => `${h.id} (${h.title})`).join(" | ")}`);
console.log(`Tokens: ${r.tokens} · Latencia: ${r.latencyMs} ms · session_id: ${r.sessionId}\n`);
console.log(r.answer);
await flushTraces();
