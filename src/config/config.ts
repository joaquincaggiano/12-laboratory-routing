/** El cliente del servicio del curso con el SDK de OpenAI. */
import "dotenv/config";
import OpenAI from "openai";

// Lee OPENAI_API_KEY y OPENAI_BASE_URL del .env.
export const client = new OpenAI();

export const MODEL = process.env.MODEL ?? "fast";
export const MODEL_EMBEDDING = process.env.MODEL_EMBEDDING ?? "embed";
export const DIMENSIONES = 1024;

/** Modelo de reranking del curso (endpoint POST /rerank, no el de chat). */
export const MODEL_RERANK = process.env.MODEL_RERANK ?? "rerank";
