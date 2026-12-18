-- Activar la extensión
CREATE EXTENSION IF NOT EXISTS vector;

-- Crear la tabla de chunks (un documento = un chunk).
-- El id es texto, no UUID: cada fila lleva el id legible del documento ("doc-05")
-- y ON CONFLICT (id) sabe qué fila actualizar al volver a indexar.
CREATE TABLE IF NOT EXISTS chunks (
  id        TEXT PRIMARY KEY,
  title     TEXT NOT NULL,
  date      DATE NOT NULL,
  text      TEXT NOT NULL,
  embedding VECTOR(1024)   -- la dimensión del modelo de embeddings (embed: 1024)
);

-- Índice HNSW para la búsqueda densa (coseno)
CREATE INDEX IF NOT EXISTS chunks_embedding_idx
  ON chunks USING hnsw (embedding vector_cosine_ops);

-- Búsqueda por palabras clave: columna generada tsv + índice GIN.
-- to_tsvector('spanish', ...) pasa a minúsculas, quita signos y reduce cada palabra a su raíz.
ALTER TABLE chunks ADD COLUMN IF NOT EXISTS tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('spanish', title || ' ' || text)) STORED;

CREATE INDEX IF NOT EXISTS chunks_tsv_idx
  ON chunks USING gin (tsv);
