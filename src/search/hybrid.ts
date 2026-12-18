import { denseSearch } from "./dense.js";
import { keywordSearch } from "./keyword.js";
import { fuse } from "./rrf.js";
import { Hit } from "../types/common.types.js";

/** Cuántos candidatos pide cada buscador antes de fusionar (más que k, para que la fusión tenga de dónde elegir). */
const CANDIDATES = 5;

/**
 * Búsqueda híbrida: fusiona con RRF la búsqueda densa (significado) y la de palabras clave
 * (términos exactos). Se fusiona por posición porque sus scores no están en la misma escala.
 */
export async function hybridSearch(
  question: string,
  k: number,
): Promise<Hit[]> {
  const [dense, keyword] = await Promise.all([
    denseSearch(question, CANDIDATES),
    keywordSearch(question, CANDIDATES),
  ]);
  return fuse([dense, keyword]).slice(0, k);
}
