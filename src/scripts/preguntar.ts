import { answerQuestion } from "../pipeline/answer-question.js";
import { flushTraces } from "../tracing/tracer.js";

// Uso: npm run preguntar -- "tu pregunta"
const [question] = process.argv.slice(2);

if (!question) {
  console.error('Uso: npm run preguntar -- "pregunta"');
  process.exit(1);
}

const r = await answerQuestion(question);
console.log(`Ruta: ${r.route}${r.fallback ? " (reserva)" : ""} · Razón: ${r.reason}`);
console.log(`Documentos: ${r.ids.join(", ") || "ninguno (sin búsqueda)"}`);
const t = r.tokens;
console.log(
  `Tokens: ${t.total} (clasificador ${t.classifier} · reescritura ${t.rewrite} · re-ranking ${t.rerank} · generación ${t.generation})`,
);
console.log(`Latencia: ${r.latencyMs} ms · session_id: ${r.sessionId}\n`);
console.log(r.answer);
await flushTraces();
