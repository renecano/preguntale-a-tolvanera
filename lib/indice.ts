import corpus from "@/data/corpus.json";
import { crearIndice, type Indice } from "./agente";
import type { Corpus } from "./tipos";

let guardado: Indice | undefined;

export function obtenerIndice(): Indice {
  return (guardado ??= crearIndice(corpus as Corpus));
}
