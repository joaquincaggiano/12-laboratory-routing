import { readFile } from "node:fs/promises";
import pg from "pg";
import "dotenv/config";
import { embed } from "../embeddings/embeddings.js";
import { CORPUS } from "../data/corpus.js";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

await client.query(
  await readFile(new URL("../../schema.sql", import.meta.url), "utf8"),
);

// Se embebe title + text: el mismo contenido sobre el que buscará tsv.
const vectors = await embed(CORPUS.map((d) => `${d.title} ${d.text}`));

for (const [i, doc] of CORPUS.entries()) {
  // ON CONFLICT: volver a indexar actualiza la fila en lugar de duplicarla.
  await client.query(
    `INSERT INTO chunks (id, title, date, text, embedding)
     VALUES ($1, $2, $3, $4, $5::vector)
     ON CONFLICT (id) DO UPDATE
       SET title = $2, date = $3, text = $4, embedding = $5::vector`,
    [doc.id, doc.title, doc.date, doc.text, JSON.stringify(vectors[i])],
  );
}

const { rows } = await client.query("SELECT count(*) FROM chunks");
console.log(`Tabla chunks: ${rows[0].count} filas`);
await client.end();
