import { denseSearch } from "../search/dense.js";
import { hybridSearch } from "../search/hybrid.js";
import { rewriteQuery } from "../search/rewrite-query.js";
import { currentTokens } from "../tracing/tracer.js";
import { Searcher } from "../types/common.types.js";
import { rerankWithUsage } from "./rerank.js";
import { RouteResult, RouteStrategy, StrategyConfig } from "./types.js";

/** Ejecuta un paso y devuelve su resultado y los tokens que gastó (los pasos van en serie). */
async function metered<T>(fn: () => Promise<T>): Promise<[T, number]> {
  const before = currentTokens();
  const value = await fn();
  return [value, currentTokens() - before];
}

/**
 * Construye una RouteStrategy a partir de su receta. Es el único ejecutor:
 * los pasos se componen según los flags, sin mirar el nombre de la ruta.
 */
export function createStrategy(config: StrategyConfig): RouteStrategy {
  const searcher: Searcher = config.hybrid ? hybridSearch : denseSearch;

  return {
    config,
    async run(question: string): Promise<RouteResult> {
      const tokens = { rewrite: 0 };
      const rerank = { searchUnits: 0, latencyMs: 0, retries: 0, failed: false };
      if (!config.search) return { hits: [], tokens, rerank };

      let query = question;
      if (config.rewrite) {
        [query, tokens.rewrite] = await metered(() => rewriteQuery(question));
      }

      // Los candidatos llegan completos: el corte a topN va después del re-ranking.
      const candidates = await searcher(query, config.candidates);

      if (!config.rerank)
        return { hits: candidates.slice(0, config.topN), tokens, rerank };

      // El modelo puntúa contra la pregunta original, no contra la reescrita.
      const { hits, ...usage } = await rerankWithUsage(
        question,
        candidates,
        config.topN,
      );
      return { hits, tokens, rerank: usage };
    },
  };
}
