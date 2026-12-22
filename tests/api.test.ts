import { afterEach, describe, expect, it, vi } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { POST } from "@/app/api/preguntar/route";
import { responderConClaude } from "@/lib/claude";
import { obtenerIndice } from "@/lib/indice";

const pedir = (cuerpo: string) => POST(new Request("http://prueba/api/preguntar", { method: "POST", body: cuerpo }));
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/preguntar", () => {
  it("responde con citas sin clave de modelo", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const res = await pedir(JSON.stringify({ pregunta: "¿Con cuánto paso una materia?" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ modo: "citas", encontrada: true });
  });
  it.each(["no es json", "{}", '{"pregunta":" "}', JSON.stringify({ pregunta: "a".repeat(401) })])("rechaza %.20s", async (c) => {
    expect((await pedir(c)).status).toBe(400);
  });
});

/** Simula el ejecutor del SDK: corre "buscar" y devuelve el texto dado. */
const clienteFalso = (texto: string, stop_reason = "end_turn") => ({
  beta: { messages: { toolRunner: async ({ tools }: { tools: { name: string; run: (x: unknown) => Promise<string> }[] }) => {
    await tools.find((t) => t.name === "buscar")!.run({ consulta: "límite de faltas" });
    return { stop_reason, content: [{ type: "text", text: texto }] };
  } } },
}) as unknown as Pick<Anthropic, "beta">;

describe("modo Claude", () => {
  const usar = (texto: string, motivo?: string) => responderConClaude(obtenerIndice(), "¿Cuántas faltas?", clienteFalso(texto, motivo));
  it("acepta una respuesta sostenida en un pasaje consultado", async () => {
    expect(await usar("Siete [[reglamento-academico-2-1]].")).toMatchObject({ modo: "claude", redaccion: "Siete [1]." });
  });
  it("descarta respuestas sin cita, cortadas o rechazadas", async () => {
    expect(await usar("Siete, créeme.")).toBeNull();
    expect(await usar("Siete [[reglamento-academico-2-1]].", "max_tokens")).toBeNull();
    expect(await usar("", "refusal")).toBeNull();
  });
  it("transmite que no hay respuesta", async () => {
    expect(await usar("SIN RESPUESTA")).toMatchObject({ encontrada: false, citas: [] });
  });
});
