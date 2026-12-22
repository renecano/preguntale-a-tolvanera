import type { Indice } from "./agente";
import { oraciones, terminos } from "./texto";
import type { Cita } from "./tipos";

const LARGO_CITA = 480;

/** Elige las oraciones seguidas que mejor responden, copiadas tal cual del documento. */
export function extraer(texto: string, buscados: Set<string>, idf: (t: string) => number): string {
  const lista = oraciones(texto);
  if (texto.length <= LARGO_CITA || lista.length < 2) return texto.trim();
  let mejor = { puntos: -1, desde: 0, hasta: 1 };
  for (let desde = 0; desde < lista.length; desde++) {
    let largo = 0;
    const vistos = new Set<string>();
    let puntos = 0;
    for (let hasta = desde; hasta < lista.length; hasta++) {
      largo += lista[hasta].length;
      if (hasta > desde && largo > LARGO_CITA) break;
      for (const t of terminos(lista[hasta])) if (buscados.has(t) && !vistos.has(t)) { vistos.add(t); puntos += idf(t); }
      if (puntos > mejor.puntos + 1e-9) mejor = { puntos, desde, hasta: hasta + 1 };
    }
  }
  return lista.slice(mejor.desde, mejor.hasta).join("").trim();
}

export function crearCita(indice: Indice, fragmentoId: string, buscados: Set<string>): Cita {
  const f = indice.buscador.porId.get(fragmentoId);
  const fuente = f && indice.buscador.fuentes.get(f.fuenteId);
  if (!f || !fuente) throw new Error(`Fragmento desconocido: ${fragmentoId}`);
  return {
    fragmentoId, fuenteId: fuente.id, documento: fuente.titulo, vigencia: fuente.vigencia,
    seccion: f.seccion, titulo: f.titulo, capitulo: f.capitulo,
    url: `/documentos/${fuente.id}#${f.ancla}`,
    textual: extraer(f.texto, buscados, (t) => indice.buscador.idf(t)),
    contexto: f.texto,
  };
}

/**
 * Convierte las marcas [[id]] que escribe el modelo en [1], [2]… y descarta las que no correspondan
 * a un fragmento que de verdad consultó. Devuelve null si no queda ninguna cita válida.
 */
export function resolverMarcas(
  indice: Indice, texto: string, consultados: Set<string>, buscados: Set<string>,
): { redaccion: string; citas: Cita[] } | null {
  const orden: string[] = [];
  const redaccion = texto.replace(/\s*\[\[([^\]]+)\]\]/g, (_, dentro: string) =>
    dentro.split(/[,;]/).map((id) => id.trim()).filter((id) => consultados.has(id)).map((id) => {
      if (!orden.includes(id)) orden.push(id);
      return ` [${orden.indexOf(id) + 1}]`;
    }).join(""),
  ).trim();
  if (!orden.length) return null;
  return { redaccion, citas: orden.map((id) => crearCita(indice, id, buscados)) };
}
