import { Buscador, type Resultado } from "./buscador";
import { CONCEPTOS, type Concepto } from "./conceptos";
import { crearCita } from "./citas";
import { Grafo, conceptosDePregunta } from "./grafo";
import { terminos } from "./texto";
import type { Corpus, Paso, Respuesta } from "./tipos";

/** Qué parte de la pregunta (ponderada por rareza) debe aparecer en un mismo fragmento para citarlo. */
const COBERTURA_SUFICIENTE = 0.72;
const COBERTURA_MINIMA = 0.55;
/** Nombres demasiado generales para que coincidir con ellos baste como respuesta. */
const GENERALES = new Set(["beca", "calificacion"]);

export interface Indice { corpus: Corpus; buscador: Buscador; grafo: Grafo }

export function crearIndice(corpus: Corpus): Indice {
  return { corpus, buscador: new Buscador(corpus), grafo: new Grafo(corpus) };
}

/** Separa "¿Cuántas faltas puedo tener y cómo pido una beca?" en dos búsquedas. */
export function dividir(pregunta: string): string[] {
  const partes = pregunta
    .split(/\?\s*|\s+y\s+(?=(?:qu[eé]|c[oó]mo|cu[aá]l(?:es)?|cu[aá]ndo|cu[aá]nt[oa]s?|d[oó]nde|si)\s)/i)
    .map((p) => p.replace(/[¿?]/g, "").trim())
    .filter((p) => terminos(p).length > 0);
  return partes.length > 1 ? partes.slice(0, 3) : [pregunta];
}

function terminosDe(conceptos: Concepto[]): Set<string> {
  return new Set(conceptos.flatMap((c) => c.oficial.flatMap(terminos)));
}

/** Los términos coloquiales cuentan como cubiertos si el fragmento trata el concepto que nombran. */
function cobertura(indice: Indice, fragmentoId: string, pregunta: string[], conceptos: Concepto[]): number {
  const suyos = new Set(indice.grafo.conceptosDe.get(fragmentoId) ?? []);
  const cubiertos = new Set(conceptos.filter((c) => suyos.has(c.id)).flatMap((c) => c.alias.flatMap(terminos)));
  let total = 0;
  let hay = 0;
  for (const t of new Set(pregunta)) {
    const peso = indice.buscador.idf(t);
    total += peso;
    if (indice.buscador.contiene(fragmentoId, t) || cubiertos.has(t)) hay += peso;
  }
  const propia = total ? hay / total : 0;
  const temas = indice.grafo.temasDe.get(fragmentoId) ?? [];
  const esElTema = conceptos.some((c) => !GENERALES.has(c.id) && temas.includes(c.id));
  return esElTema ? Math.max(COBERTURA_MINIMA, propia) : propia;
}

interface Hallazgo extends Resultado { cobertura: number }

function investigar(indice: Indice, pregunta: string, pasos: Paso[]): Hallazgo[] {
  const { buscador, grafo } = indice;
  const base = terminos(pregunta);
  const conceptos = conceptosDePregunta(pregunta);
  const pesos = new Map(base.map((t) => [t, 1]));
  const candidatos = new Map<string, Hallazgo>();

  const agregar = (ids: string[]) => {
    for (const id of ids) {
      const fragmento = buscador.porId.get(id);
      if (!fragmento) continue;
      const c = cobertura(indice, id, base, conceptos);
      candidatos.set(id, { fragmento, puntos: buscador.puntuar(id, pesos) * (0.4 + c), cobertura: c });
    }
  };
  const reordenar = () => agregar([...candidatos.keys()]);
  const mejores = () => [...candidatos.values()].sort((a, b) => b.puntos - a.puntos);
  const basta = () => (mejores()[0]?.cobertura ?? 0) >= COBERTURA_SUFICIENTE;

  agregar(buscador.buscar(pesos, 12).map((r) => r.fragmento.id));
  pasos.push({ accion: "buscar", detalle: `"${pregunta}": ${candidatos.size} fragmentos candidatos.` });

  if (conceptos.length) {
    // El peso baja para que el vocabulario oficial complete la pregunta sin sustituirla.
    for (const t of terminosDe(conceptos)) if (!pesos.has(t)) pesos.set(t, 0.45);
    agregar(buscador.buscar(pesos, 12).map((r) => r.fragmento.id));
    reordenar();
    pasos.push({
      accion: "ampliar",
      detalle: `Busqué también con las palabras de los documentos: ${conceptos.map((c) => c.oficial[0]).join(", ")}.`,
    });
  }

  if (!basta() && candidatos.size) {
    const antes = candidatos.size;
    agregar(mejores().slice(0, 4).flatMap((h) => grafo.vecinos(h.fragmento.id)));
    for (const c of conceptos) agregar(grafo.fragmentosDe.get(c.id) ?? []);
    pasos.push({
      accion: "seguir grafo",
      detalle: `Lo encontrado no cubría toda la pregunta. Seguí artículos relacionados y revisé ${candidatos.size - antes} fragmentos más.`,
    });
  }
  return mejores();
}

export function responder(indice: Indice, pregunta: string): Respuesta {
  const pasos: Paso[] = [];
  const partes = dividir(pregunta);
  if (partes.length > 1) pasos.push({ accion: "planear", detalle: `Son ${partes.length} dudas: ${partes.join(" / ")}.` });

  const elegidos = new Map<string, string>();
  let sinRespuesta = 0;
  for (const parte of partes) {
    const hallazgos = investigar(indice, parte, pasos).filter((h) => h.cobertura >= COBERTURA_MINIMA);
    const primero = hallazgos[0];
    if (!primero) { sinRespuesta++; continue; }
    const cupo = partes.length > 1 ? 2 : 3;
    hallazgos
      .filter((h) => h.puntos >= primero.puntos * 0.6)
      .slice(0, cupo)
      .forEach((h) => { if (!elegidos.has(h.fragmento.id)) elegidos.set(h.fragmento.id, parte); });
  }

  const conceptos = conceptosDePregunta(pregunta);
  const citas = [...elegidos].map(([id, parte]) => {
    const propios = conceptosDePregunta(parte);
    return crearCita(indice, id, new Set([...terminos(parte), ...terminosDe(propios)]));
  });
  pasos.push({
    accion: "decidir",
    detalle: citas.length
      ? `${citas.length === 1 ? "Un pasaje responde" : `${citas.length} pasajes responden`} a la pregunta.${sinRespuesta ? " Una parte quedó sin respuesta en los documentos." : ""}`
      : "Ningún pasaje cubre la pregunta. Prefiero decirlo que adivinar.",
  });
  return {
    pregunta, encontrada: citas.length > 0, modo: "citas", redaccion: null, citas,
    conceptos: conceptos.map((c) => c.nombre), pasos,
  };
}

export function nombreConcepto(id: string): string {
  return CONCEPTOS.find((c) => c.id === id)?.nombre ?? id;
}
