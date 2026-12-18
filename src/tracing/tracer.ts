import { AsyncLocalStorage } from "node:async_hooks";
import "dotenv/config";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import {
  LangfuseSpan,
  propagateAttributes,
  startObservation,
} from "@langfuse/tracing";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";

// El SDK de Langfuse se apoya en OpenTelemetry: el procesador envía cada span a Langfuse.
const processor = new LangfuseSpanProcessor({
  publicKey: process.env.LANGFUSE_PUBLIC_KEY,
  secretKey: process.env.LANGFUSE_SECRET_KEY,
  baseUrl: process.env.LANGFUSE_HOST ?? process.env.LANGFUSE_BASE_URL,
});
const provider = new NodeTracerProvider({ spanProcessors: [processor] });
provider.register();

type Run = { root: LangfuseSpan; tokens: number };

// La traza activa viaja con el flujo asíncrono: así llm(), embed() y los buscadores
// registran su fase sin tener que recibir la traza como parámetro.
const storage = new AsyncLocalStorage<Run>();

/**
 * Abre una traza con su session_id, ejecuta fn dentro de ella y devuelve el resultado
 * junto con los tokens totales gastados y el id de la traza.
 */
export async function withTrace<T>(
  opts: {
    name: string;
    sessionId: string;
    input: unknown;
    /** Qué se guarda como output de la traza (por defecto, el resultado entero). */
    summarize?: (result: T) => unknown;
  },
  fn: () => Promise<T>,
): Promise<{ result: T; tokens: number; traceId: string }> {
  // propagateAttributes marca la traza con el sessionId.
  return propagateAttributes({ sessionId: opts.sessionId }, async () => {
    // La observación raíz: su input/output pasan a ser los de la traza.
    const root = startObservation(opts.name, { input: opts.input });
    const run: Run = { root, tokens: 0 };
    try {
      const result = await storage.run(run, fn);
      root.update({ output: opts.summarize ? opts.summarize(result) : result });

      return {
        result,
        tokens: run.tokens,
        traceId: root.traceId,
      };
    } catch (error) {
      root.update({ level: "ERROR", statusMessage: String(error) });
      throw error;
    } finally {
      root.end();
    }
  });
}

type PhaseRecord = {
  name: string;
  input?: unknown;
  output?: unknown;
  startMs: number;
  endMs?: number;
  /** Si lleva usage se registra como generation (cuenta tokens); si no, como span. */
  model?: string;
  usage?: { input: number; output: number };
  error?: string;
};

/** Registra una fase en la traza activa. Sin traza activa, no hace nada. */
export function record(r: PhaseRecord): void {
  const run = storage.getStore();
  if (!run) return;

  const attributes = {
    input: r.input,
    output: r.output,
    ...(r.error && { level: "ERROR" as const, statusMessage: r.error }),
  };

  // La fase se creó "después de ocurrir": se le pone su hora de inicio y se cuelga de la raíz.
  const options = {
    startTime: new Date(r.startMs),
    parentSpanContext: run.root.otelSpan.spanContext(),
  };
  const endTime = new Date(r.endMs ?? Date.now());

  if (r.usage) {
    const total = r.usage.input + r.usage.output;
    run.tokens += total;
    startObservation(
      r.name,
      {
        ...attributes,
        model: r.model,
        usageDetails: { input: r.usage.input, output: r.usage.output, total },
      },
      { ...options, asType: "generation" },
    ).end(endTime);
  } else {
    startObservation(r.name, attributes, { ...options, asType: "span" }).end(
      endTime,
    );
  }
}

/** Ejecuta fn y registra una fase con su input, output (resumido por summarize) y latencia. */
export async function phase<T>(
  name: string,
  input: unknown,
  fn: () => Promise<T>,
  summarize: (result: T) => unknown = (result) => result,
): Promise<T> {
  const startMs = Date.now();
  try {
    const result = await fn();
    record({
      name,
      input,
      output: summarize(result),
      startMs,
    });

    return result;
  } catch (error) {
    record({ name, input, startMs, error: String(error) });
    throw error;
  }
}

/** Envía a Langfuse los spans pendientes. Llamar al terminar un script. */
export async function flushTraces(): Promise<void> {
  await processor.forceFlush();
}

/** Tokens acumulados hasta ahora en la traza activa (0 si no hay). Sirve para medir pasos por diferencia. */
export function currentTokens(): number {
  return storage.getStore()?.tokens ?? 0;
}
