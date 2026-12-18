import { Hit } from "../types/common.types.js";

/** Las seis rutas entre las que elige el router. */
export const ROUTES = [
  "factual",
  "lookup",
  "comparative",
  "vague",
  "conversational",
  "out_of_domain",
] as const;

export type Route = (typeof ROUTES)[number];

export function isRoute(value: unknown): value is Route {
  return (ROUTES as readonly string[]).includes(value as string);
}

/** Cómo se responde: con el contexto recuperado, charlando sin documentos, o con un rechazo fijo. */
export type AnswerMode = "grounded" | "chat" | "refuse";

/** Receta declarativa de una ruta: el pipeline lee de aquí, no de if por nombre. */
export type StrategyConfig = {
  /** false → no se llama a la base de datos ni a los embeddings. */
  search: boolean;
  /** Reescribe la pregunta antes de buscar. */
  rewrite: boolean;
  /** Búsqueda híbrida (densa + palabras clave) en vez de solo densa. */
  hybrid: boolean;
  /** Reordena los candidatos con el juez de relevancia antes de cortar. */
  rerank: boolean;
  /** Cuántos candidatos recupera el buscador (antes de cortar al topN). */
  candidates: number;
  /** Cuántos documentos llegan al generador. */
  topN: number;
  /** Cómo genera el pipeline la respuesta final. */
  answer: AnswerMode;
};

/** Tokens gastados por los pasos de la ruta (clasificador y generación los mide el pipeline). */
export type StepTokens = { rewrite: number; rerank: number };

export type RouteResult = {
  hits: Hit[];
  tokens: StepTokens;
};

/** El contrato del patrón Strategy: cada ruta sabe recuperar su contexto. */
export interface RouteStrategy {
  readonly config: StrategyConfig;
  run(question: string): Promise<RouteResult>;
}
