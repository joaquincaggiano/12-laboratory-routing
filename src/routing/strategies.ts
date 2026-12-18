import { createStrategy } from "./strategy.js";
import { Route, RouteStrategy, StrategyConfig } from "./types.js";

const NO_SEARCH = {
  search: false,
  rewrite: false,
  hybrid: false,
  rerank: false,
  candidates: 0,
  topN: 0,
} as const;

export const STRATEGIES: Record<Route, StrategyConfig> = {
  factual: {
    search: true,
    rewrite: false,
    hybrid: false,
    rerank: false,
    candidates: 3,
    topN: 3,
    answer: "grounded",
  },
  lookup: {
    search: true,
    rewrite: false,
    hybrid: true,
    rerank: false,
    candidates: 3,
    topN: 3,
    answer: "grounded",
  },
  comparative: {
    search: true,
    rewrite: false,
    hybrid: false,
    rerank: true,
    candidates: 20,
    topN: 3,
    answer: "grounded",
  },
  vague: {
    search: true,
    rewrite: true,
    hybrid: false,
    rerank: false,
    candidates: 3,
    topN: 3,
    answer: "grounded",
  },
  conversational: { ...NO_SEARCH, answer: "chat" },
  out_of_domain: { ...NO_SEARCH, answer: "refuse" },
};

const REGISTRY = Object.fromEntries(
  Object.entries(STRATEGIES).map(([route, config]) => [
    route,
    createStrategy(config),
  ]),
) as Record<Route, RouteStrategy>;

/** La estrategia ya construida de una ruta. */
export function strategyFor(route: Route): RouteStrategy {
  return REGISTRY[route];
}
