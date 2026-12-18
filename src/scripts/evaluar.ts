import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { Answer, answerQuestion } from "../pipeline/answer-question.js";
import { isRoute, ROUTES, Route } from "../routing/types.js";
import { flushTraces } from "../tracing/tracer.js";

type Pregunta = {
  id: string;
  question: string;
  expected: Route;
  boundary: boolean;
  note: string;
};

type Row = { p: Pregunta; r?: Answer; error?: string };

/** La ruta más cara: es contra la que se compara "no usar router". */
const MOST_EXPENSIVE: Route = "comparative";

// --limit N: solo las N primeras preguntas, sin escribir archivos (para probar barato).
const limitArg = process.argv.indexOf("--limit");
const limit = limitArg >= 0 ? Number(process.argv[limitArg + 1]) : undefined;

const preguntas: Pregunta[] = JSON.parse(
  await readFile(
    new URL("../../preguntas_router.json", import.meta.url),
    "utf8",
  ),
);
for (const p of preguntas) {
  if (!isRoute(p.expected))
    throw new Error(`${p.id}: ruta esperada inválida "${p.expected}"`);
}
const selected = limit ? preguntas.slice(0, limit) : preguntas;

// Todas las ejecuciones comparten session_id: en Langfuse se ven juntas.
const sessionId = `eval-router-${new Date().toISOString().slice(0, 19)}-${randomUUID().slice(0, 4)}`;
console.log(`session_id: ${sessionId}\n`);

// En serie (no en paralelo): así las latencias son comparables.
async function run(p: Pregunta, forceRoute?: Route): Promise<Row> {
  try {
    return { p, r: await answerQuestion(p.question, sessionId, forceRoute) };
  } catch (error) {
    return { p, error: String(error) };
  }
}

console.log("── Con router ──");
const routed: Row[] = [];
for (const p of selected) {
  const row = await run(p);
  routed.push(row);
  const ok = row.r?.route === p.expected;
  console.log(
    `${p.id} ${ok ? "✓" : "✗"} esperada=${p.expected} elegida=${row.r?.route ?? "-"} ${row.r ? `${row.r.tokens.total} tok ${row.r.latencyMs} ms` : "ERROR " + row.error}`,
  );
}

console.log(`\n── Sin router (todas por ${MOST_EXPENSIVE}) ──`);
const baseline: Row[] = [];
for (const p of selected) {
  const row = await run(p, MOST_EXPENSIVE);
  baseline.push(row);
  console.log(
    `${p.id} ${row.r ? `${row.r.tokens.total} tok ${row.r.latencyMs} ms` : "ERROR " + row.error}`,
  );
}

// ── Métricas ──────────────────────────────────────────────────────────────────
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const done = routed.filter((x): x is Row & { r: Answer } => !!x.r);

// 1. Acierto
const correct = done.filter((x) => x.r.route === x.p.expected).length;
const accuracy = (100 * correct) / (selected.length || 1);

// 2. Matriz de confusión: filas = esperada, columnas = elegida.
const matrix = Object.fromEntries(
  ROUTES.map((e) => [e, Object.fromEntries(ROUTES.map((c) => [c, 0]))]),
) as Record<Route, Record<Route, number>>;
for (const x of done) matrix[x.p.expected][x.r.route]++;

// 3. Coste por ruta elegida (re-ranking y demás pasos por separado).
const perRoute = ROUTES.map((route) => {
  const rs = done.filter((x) => x.r.route === route).map((x) => x.r);
  return {
    route,
    n: rs.length,
    classifier: avg(rs.map((r) => r.tokens.classifier)),
    rewrite: avg(rs.map((r) => r.tokens.rewrite)),
    rerankUnits: avg(rs.map((r) => r.rerank.searchUnits)),
    rerankMs: avg(rs.map((r) => r.rerank.latencyMs)),
    generation: avg(rs.map((r) => r.tokens.generation)),
    total: avg(rs.map((r) => r.tokens.total)),
    latencyMs: avg(rs.map((r) => r.latencyMs)),
  };
}).filter((x) => x.n > 0);

// 4. Coste de no usar router.
const baseDone = baseline.filter((x): x is Row & { r: Answer } => !!x.r);
const cost = {
  routedTokens: sum(done.map((x) => x.r.tokens.total)),
  baseTokens: sum(baseDone.map((x) => x.r.tokens.total)),
  baseRerankUnits: sum(baseDone.map((x) => x.r.rerank.searchUnits)),
  baseRerankMs: avg(baseDone.map((x) => x.r.rerank.latencyMs)),
  baseRerankFailed: baseDone.filter((x) => x.r.rerank.failed).length,
  baseRerankRetries: sum(baseDone.map((x) => x.r.rerank.retries)),
  routedRerankFailed: done.filter((x) => x.r.rerank.failed).length,
  routedRerankRetries: sum(done.map((x) => x.r.rerank.retries)),
  routedRerankUnits: sum(done.map((x) => x.r.rerank.searchUnits)),
  routedRerankMs: avg(done.map((x) => x.r.rerank.latencyMs)),
  routedMs: avg(done.map((x) => x.r.latencyMs)),
  baseMs: avg(baseDone.map((x) => x.r.latencyMs)),
};
const savedPct = cost.baseTokens
  ? (100 * (cost.baseTokens - cost.routedTokens)) / cost.baseTokens
  : 0;

const mismatches = done.filter((x) => x.r.route !== x.p.expected);
const failures = [...routed, ...baseline].filter((x) => x.error);
const fallbacks = done.filter((x) => x.r.fallback).length;

// ── Salida por consola ────────────────────────────────────────────────────────
const f0 = (n: number) => n.toFixed(0);
console.log(
  `\nAcierto del router: ${accuracy.toFixed(0)}% (${correct}/${selected.length})`,
);
if (fallbacks)
  console.log(`Fallos del clasificador (ruta de reserva): ${fallbacks}`);
console.log("\nMatriz de confusión (filas = esperada, columnas = elegida)");
console.log(
  "".padEnd(15) + ROUTES.map((c) => c.slice(0, 6).padStart(7)).join(""),
);
for (const e of ROUTES) {
  console.log(
    e.padEnd(15) + ROUTES.map((c) => String(matrix[e][c]).padStart(7)).join(""),
  );
}
console.log(
  "\nRuta            n  clasif.  reescr.   gener.   total   latencia   re-rank (units · ms)",
);
for (const s of perRoute) {
  console.log(
    `${s.route.padEnd(14)} ${String(s.n).padStart(2)} ${[s.classifier, s.rewrite, s.generation, s.total].map((v) => f0(v).padStart(8)).join("")} ${f0(s.latencyMs).padStart(8)} ms   ${s.rerankUnits.toFixed(1)} · ${f0(s.rerankMs)} ms`,
  );
}
console.log(
  `\nSin router (todo por ${MOST_EXPENSIVE}): ${cost.baseTokens} tokens + ${cost.baseRerankUnits} search units de re-ranking · ${f0(cost.baseMs)} ms de media (re-ranking: ${f0(cost.baseRerankMs)} ms)`,
);
console.log(
  `Con router: ${cost.routedTokens} tokens + ${cost.routedRerankUnits} search units · ${f0(cost.routedMs)} ms de media → ahorro ${savedPct.toFixed(0)}% de tokens`,
);
console.log(
  `Re-ranking fallido (orden original): ${cost.routedRerankFailed} con router, ${cost.baseRerankFailed} sin router · reintentos por 429: ${cost.routedRerankRetries} / ${cost.baseRerankRetries}`,
);
if (mismatches.length) {
  console.log(
    "\nRutas que no coinciden (mira la razón para afinar el prompt):",
  );
  for (const x of mismatches) {
    console.log(
      `  ${x.p.id} esperada=${x.p.expected} elegida=${x.r.route}${x.p.boundary ? " [frontera]" : ""}\n    "${x.p.question}"\n    razón: ${x.r.reason}`,
    );
  }
}
for (const x of failures) console.log(`ERROR ${x.p.id}: ${x.error}`);

// ── Markdown (entregable) ─────────────────────────────────────────────────────
if (!limit) {
  const md = (s: string) => s.replace(/\|/g, "\\|");
  const lines = [
    "# Resultados de la evaluación del router",
    "",
    `Sesión de Langfuse: \`${sessionId}\``,
    "",
    "## Acierto del router",
    "",
    `**${accuracy.toFixed(0)}%** (${correct}/${selected.length} preguntas con la ruta esperada).`,
    "",
    "## Matriz de confusión",
    "",
    "Filas: ruta esperada. Columnas: ruta elegida.",
    "",
    `| esperada \\ elegida | ${ROUTES.join(" | ")} |`,
    `|---|${ROUTES.map(() => "---").join("|")}|`,
    ...ROUTES.map(
      (e) => `| **${e}** | ${ROUTES.map((c) => matrix[e][c]).join(" | ")} |`,
    ),
    "",
    "## Coste por ruta (medias)",
    "",
    "Los tokens son de chat (clasificador, reescritura y generación). El modelo de reranking no devuelve tokens: se factura en *search units* y su coste se ve en la latencia.",
    "",
    "Re-ranking: search units y latencia medias por pregunta.",
    "",
    "| Ruta | n | Clasificador | Reescritura | Generación | Total (tokens) | Latencia | Re-ranking (units) | Re-ranking (ms) |",
    "|---|---|---|---|---|---|---|---|---|",
    ...perRoute.map(
      (s) =>
        `| ${s.route} | ${s.n} | ${f0(s.classifier)} | ${f0(s.rewrite)} | ${f0(s.generation)} | ${f0(s.total)} | ${f0(s.latencyMs)} ms | ${s.rerankUnits.toFixed(1)} | ${f0(s.rerankMs)} ms |`,
    ),
    "",
    "## Coste de no usar router",
    "",
    `Pasar las ${selected.length} preguntas por \`${MOST_EXPENSIVE}\` (sin clasificador):`,
    "",
    "| | Tokens totales | Re-ranking (search units) | Re-ranking (ms, media) | Latencia media |",
    "|---|---|---|---|---|",
    `| Sin router (${MOST_EXPENSIVE}) | ${cost.baseTokens} | ${cost.baseRerankUnits} | ${f0(cost.baseRerankMs)} | ${f0(cost.baseMs)} ms |`,
    `| Con router | ${cost.routedTokens} | ${cost.routedRerankUnits} | ${f0(cost.routedRerankMs)} | ${f0(cost.routedMs)} ms |`,
    "",
    `Re-ranking fallido (se conservó el orden original): ${cost.routedRerankFailed} con router, ${cost.baseRerankFailed} sin router. Reintentos por límite de frecuencia (429): ${cost.routedRerankRetries} con router, ${cost.baseRerankRetries} sin router. La latencia del re-ranking incluye esas esperas.`,
    "",
    `Ahorro de tokens con router: **${savedPct.toFixed(0)}%**.`,
    "",
    "## Detalle",
    "",
    "| Id | Pregunta | Esperada | Elegida | ✓ | Razón |",
    "|---|---|---|---|---|---|",
    ...routed.map((x) =>
      x.r
        ? `| ${x.p.id}${x.p.boundary ? " (frontera)" : ""} | ${md(x.p.question)} | ${x.p.expected} | ${x.r.route} | ${x.r.route === x.p.expected ? "✅" : "❌"} | ${md(x.r.reason)} |`
        : `| ${x.p.id} | ${md(x.p.question)} | ${x.p.expected} | - | ❌ | ERROR ${md(x.error ?? "")} |`,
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
