export type TipoFuente = "reglamento" | "becas" | "calendario" | "plan de estudios" | "proceso";

export interface Fuente {
  id: string;
  titulo: string;
  tipo: TipoFuente;
  vigencia: string;
}

export interface Fragmento {
  id: string;
  fuenteId: string;
  /** "Artículo 5.3", o "Apartado P2" cuando la clave no es numérica. */
  seccion: string;
  titulo: string;
  /** Ancla del artículo dentro de la página del documento. */
  ancla: string;
  capitulo: string;
  texto: string;
}

export interface Corpus {
  fuentes: Fuente[];
  fragmentos: Fragmento[];
}

export interface Cita {
  fragmentoId: string;
  fuenteId: string;
  documento: string;
  vigencia: string;
  seccion: string;
  titulo: string;
  capitulo: string;
  /** Ruta del documento con el ancla del artículo citado. */
  url: string;
  /** Copia literal de un tramo de `contexto`. */
  textual: string;
  contexto: string;
}

export interface Paso {
  accion: "planear" | "buscar" | "ampliar" | "seguir grafo" | "decidir";
  detalle: string;
}

export interface Respuesta {
  pregunta: string;
  encontrada: boolean;
  modo: "citas" | "claude";
  /** En modo Claude, texto con marcas [1], [2] que apuntan a `citas`. */
  redaccion: string | null;
  citas: Cita[];
  conceptos: string[];
  pasos: Paso[];
}
