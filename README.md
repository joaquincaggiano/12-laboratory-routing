# Laboratorio 12: Router de estrategias de RAG

Un router decide, para cada pregunta de la tienda (Vitalcore, nutrición deportiva), qué estrategia de RAG aplicar, y la evaluación mide si acierta y cuánto cuesta cada camino. Reutiliza sin cambios el código del laboratorio de retrieval (corpus, `denseSearch`, `keywordSearch`, `rrf`, `hybridSearch`, `rewriteQuery` y las trazas en Langfuse).

## Cómo ejecutarlo

Requisitos: Node.js, Docker y un `.env` (se parte de `.env.example`; **no** va en el zip).

```bash
cp .env.example .env          # rellena OPENAI_API_KEY y las claves de Langfuse
npm ci
docker compose up -d          # Postgres + pgvector en el puerto 5433
npm run indexar               # embebe el corpus (30 documentos) en la tabla chunks

# Una pregunta (muestra ruta, razón, documentos y coste por paso)
npm run preguntar -- "Compara la Kreator Mono de 500 g con la de 1 kg: ¿cuál sale más barata por gramo?"

# Evaluación (15 preguntas de preguntas_router.json; escribe resultados.md)
npm run evaluar
npm run evaluar -- --limit 2  # ensayo barato: solo las 2 primeras, sin escribir archivos

docker compose down           # al terminar
```

Variables del `.env`: `MODEL=fast` (clasificador, reescritura y generación), `MODEL_EMBEDDING=embed`, `MODEL_RERANK=rerank` (modelo de reranking del curso).

## Cómo está organizado

```
src/routing/
  types.ts           Route, StrategyConfig, RouteStrategy
  strategies.ts      STRATEGIES: la configuración de cada ruta, en un solo sitio
  strategy.ts        createStrategy(config): único ejecutor, compone los pasos según los flags
  classify-query.ts  classifyQuery(): modelo fast + salida estructurada, con ruta de reserva
  rerank.ts          rerank(): modelo `rerank` del curso (POST /rerank), con reintentos
src/pipeline/answer-question.ts   clasifica → ejecuta la ruta → responde
src/scripts/evaluar.ts            acierto, matriz de confusión y coste
```

Patrón **Strategy**: cada ruta es una `RouteStrategy` construida desde su entrada de `STRATEGIES` (`search`, `rewrite`, `hybrid`, `rerank`, `candidates`, `topN`, `answer`). El pipeline no tiene `if` por nombre de ruta.

| Ruta | Qué hace |
| --- | --- |
| `factual` | Densa → top-3 |
| `lookup` | Híbrida → top-3 |
| `comparative` | Densa top-20 → re-ranking → top-3 |
| `vague` | Reescritura → densa → top-3 |
| `conversational` | Respuesta directa, sin búsqueda |
| `out_of_domain` | Rechazo fijo, sin búsqueda ni llamada al modelo |

En `conversational` y `out_of_domain` no se consulta la base de datos ni los embeddings: la traza solo tiene el span `route` con `search: false`.

## Qué cambié en el prompt del clasificador

En la primera evaluación el router acertó el 87% (13/15). Fallaron dos casos frontera, ambos enviados a `vague`: «¿Cuál de vuestras proteínas me conviene si soy vegano?» (esperada `comparative`) y «Hola, ¿cuánto cuesta el envío a Baleares?» (esperada `factual`). La `reason` mostraba que el modelo usaba `vague` siempre que la respuesta pudiera depender de detalles («requiere aclaración»), aunque la pregunta fuera clara. Acoté `vague` a los mensajes que no se entienden sin más contexto y añadí «no la uses solo porque la respuesta pueda depender de detalles». Además añadí un ejemplo a `factual` (una pregunta clara que empieza con un saludo) y otro a `comparative` (recomendar entre varios productos), y aclaré en `lookup` que cuenta aunque el tono sea informal. Con el prompt nuevo el acierto subió al 100% (15/15). Los ejemplos nuevos no son las preguntas de prueba, para no copiar las respuestas.

## Resultados

Ver `resultados.md` (acierto, matriz de confusión, coste por ruta y coste de no usar router). Es una sola pasada con un modelo no determinista: entre dos ejecuciones con el mismo prompt el acierto llegó a variar del 93% al 87%.

### Notas sobre el coste

- **El modelo `rerank` no devuelve tokens.** Su respuesta trae `meta.tokens: {}` y solo informa de `billed_units.search_units` (1 por llamada). Por eso el re-ranking se mide en search units y en milisegundos, no en tokens, y los tokens de la tabla son solo de chat (clasificador, reescritura y generación).
- **El servicio limita la frecuencia de `/rerank`** (HTTP 429). `rerank()` reintenta con espera creciente y la evaluación informa de los reintentos y de los re-rankings fallidos. La latencia del baseline «sin router» incluye esas esperas, así que exagera el coste real del re-ranking.
- **Con router se gastan más tokens que sin router** (el clasificador cuesta unos 750 tokens por pregunta y el re-ranking no gasta tokens de chat). El router ahorra latencia y llamadas de re-ranking (3 frente a 15), no tokens. Con un juez LLM como re-ranker, `comparative` costaba unos 3.000 tokens más por pregunta y la comparación salía a favor del router.
