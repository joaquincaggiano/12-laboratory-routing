import { pool, summarizeHits } from "./dense.js";
import { phase } from "../tracing/tracer.js";
import { Hit } from "../types/common.types.js";

/**
 * Búsqueda por palabras clave en Postgres (tsvector + ts_rank). Mismo contrato que denseSearch.
 * plainto_tsquery une las palabras con AND y una pregunta larga casi nunca encuentra nada:
 * se cambia '&' por '|' para unirlas con OR.
 */
export function keywordSearch(question: string, k: number): Promise<Hit[]> {
  return phase(
    "keyword search",
    { question, k },
    () => runKeywordSearch(question, k),
    summarizeHits,
  );
}

async function runKeywordSearch(question: string, k: number): Promise<Hit[]> {
  const { rows } = await pool.query(
    `WITH q AS (
       SELECT to_tsquery('spanish', replace(plainto_tsquery('spanish', $1)::text, '&', '|')) AS query
     )
     SELECT id, title, text, ts_rank(tsv, q.query) AS score
       FROM chunks, q
      WHERE tsv @@ q.query
      ORDER BY score DESC
      LIMIT $2`,
    [question, k],
  );
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    text: r.text,
    score: Number(r.score),
  }));
}
