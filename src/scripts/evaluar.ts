import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { answerQuestion, Mode } from "../pipeline/answer-question.js";
import { flushTraces } from "../tracing/tracer.js";

type Pregunta = {
  id: string;
  type: string;
  question: string;
  expected: string[];
};

type Row = {
  id: string;
  type: string;
  question: string;
  mode: Mode;
  top3: string[];
  hit: boolean;
  tokens: number;
  latencyMs: number;
  error?: string;
};

const MODES: Mode[] = ["dense", "rewrite", "multiquery", "hybrid"];

// --limit N: solo las N primeras preguntas, sin escribir archivos (para probar barato).
const limitArg = process.argv.indexOf("--limit");
const limit = limitArg >= 0 ? Number(process.argv[limitArg + 1]) : undefined;

const preguntas: Pregunta[] = JSON.parse(
  await readFile(new URL("../../preguntas.json", import.meta.url), "utf8"),
);
const selected = limit ? preguntas.slice(0, limit) : preguntas;

// Todas las ejecuciones comparten session_id: en Langfuse se ven juntas.
const sessionId = `eval-${new Date().toISOString().slice(0, 19)}-${randomUUID().slice(0, 4)}`;
console.log(`session_id: ${sessionId}`);

const rows: Row[] = [];
// En serie (no en paralelo): así las latencias son comparables entre modos.
for (const p of selected) {
  for (const mode of MODES) {
    const base = { id: p.id, type: p.type, question: p.question, mode };
    try {
      const r = await answerQuestion(p.question, mode, sessionId);
      const top3 = r.hits.map((h) => h.id);
      rows.push({
        ...base,
        top3,
        hit: top3.some((id) => p.expected.includes(id)),
        tokens: r.tokens,
        latencyMs: r.latencyMs,
      });
    } catch (error) {
      rows.push({
        ...base,
        top3: [],
        hit: false,
        tokens: 0,
        latencyMs: 0,
        error: String(error),
      });
    }
    const last = rows[rows.length - 1];
    console.log(
      `${p.id} ${mode.padEnd(10)} ${last.hit ? "✓" : "✗"} [${last.top3.join(", ")}] ${last.tokens} tok ${last.latencyMs} ms${last.error ? " ERROR " + last.error : ""}`,
    );
  }
}

// ── Resumen por modo ──────────────────────────────────────────────────────────
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);

const summary = MODES.map((mode) => {
  const r = rows.filter((x) => x.mode === mode);
  return {
    mode,
    accuracy: (100 * r.filter((x) => x.hit).length) / (r.length || 1),
    hits: r.filter((x) => x.hit).length,
    n: r.length,
    tokens: avg(r.map((x) => x.tokens)),
    latencyMs: avg(r.map((x) => x.latencyMs)),
  };
});

console.log("\nModo        Aciertos   Tokens (media)   Latencia (media)");
for (const s of summary) {
  console.log(
    `${s.mode.padEnd(11)} ${s.accuracy.toFixed(0).padStart(3)}% (${s.hits}/${s.n})   ${s.tokens.toFixed(0).padStart(6)}   ${s.latencyMs.toFixed(0).padStart(8)} ms`,
  );
}

if (!limit) {
  // ── Markdown ────────────────────────────────────────────────────────────────
  const md = (s: string) => s.replace(/\|/g, "\\|");
  const lines = [
    "# Resultados de la evaluación",
    "",
    `Sesión de Langfuse: \`${sessionId}\``,
    "",
    "## Resumen por modo",
    "",
    "| Modo | Aciertos | % | Tokens (media) | Latencia (media) |",
    "|---|---|---|---|---|",
    ...summary.map(
      (s) =>
        `| ${s.mode} | ${s.hits}/${s.n} | ${s.accuracy.toFixed(0)}% | ${s.tokens.toFixed(0)} | ${s.latencyMs.toFixed(0)} ms |`,
    ),
    "",
    "## Detalle",
    "",
    "| Id | Tipo | Pregunta | Modo | Top-3 | Acierta | Tokens | Latencia |",
    "|---|---|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        `| ${r.id} | ${r.type} | ${md(r.question)} | ${r.mode} | ${r.top3.join(", ")} | ${r.hit ? "✅" : "❌"} | ${r.tokens} | ${r.latencyMs} ms |`,
    ),
    "",
  ];
  await writeFile(
    new URL("../../resultados.md", import.meta.url),
    lines.join("\n"),
  );
  console.log("\nEscrito resultados.md");
}

await flushTraces();
