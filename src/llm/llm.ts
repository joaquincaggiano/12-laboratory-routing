import { client, MODEL } from "../config/config.js";
import { record } from "../tracing/tracer.js";

export type Usage = { inputTokens: number; outputTokens: number };

type JsonSchema = { name: string; schema: Record<string, unknown> };

/**
 * Una llamada al modelo. Con `jsonSchema` pide salida estructurada
 * (el modelo debe responder con JSON que cumpla el esquema).
 * `name` es el nombre de la fase con la que queda registrada en la traza.
 */
export async function llm(
  system: string,
  user: string,
  opts: { name: string; jsonSchema?: JsonSchema },
): Promise<{ text: string; usage: Usage }> {
  const startMs = Date.now();
  const input = { system, user };
  try {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      ...(opts.jsonSchema && {
        response_format: {
          type: "json_schema",
          json_schema: { ...opts.jsonSchema, strict: true },
        },
      }),
    });
    const text = response.choices[0].message.content ?? "";
    const usage = {
      inputTokens: response.usage?.prompt_tokens ?? 0,
      outputTokens: response.usage?.completion_tokens ?? 0,
    };
    record({
      name: opts.name,
      input,
      output: text,
      startMs,
      model: MODEL,
      usage: { input: usage.inputTokens, output: usage.outputTokens },
    });

    return { text, usage };
  } catch (error) {
    record({
      name: opts.name,
      input,
      startMs,
      model: MODEL,
      error: String(error),
    });
    throw error;
  }
}
