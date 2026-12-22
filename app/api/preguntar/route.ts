import { responder } from "@/lib/agente";
import { responderConClaude } from "@/lib/claude";
import { obtenerIndice } from "@/lib/indice";
import { z } from "zod";

export const maxDuration = 60;

const Entrada = z.object({ pregunta: z.string().trim().min(3).max(400) });

export async function POST(peticion: Request) {
  const entrada = Entrada.safeParse(await peticion.json().catch(() => null));
  if (!entrada.success) {
    return Response.json({ error: "Escribe una pregunta de entre 3 y 400 caracteres." }, { status: 400 });
  }
  const { pregunta } = entrada.data;
  const indice = obtenerIndice();
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const respuesta = await responderConClaude(indice, pregunta);
      if (respuesta) return Response.json(respuesta);
    } catch (error) {
      console.error("Claude no respondió; uso las citas textuales.", error);
    }
  }
  return Response.json(responder(indice, pregunta));
}
