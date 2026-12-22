import { terminos } from "./texto";
import type { Corpus, Fragmento, Fuente } from "./tipos";

export interface Resultado { fragmento: Fragmento; puntos: number }

const K1 = 1.2;
const B = 0.45;

/** BM25 en memoria. El título pesa el triple porque resume de qué trata el fragmento. */
export class Buscador {
  readonly porId = new Map<string, Fragmento>();
  readonly fuentes = new Map<string, Fuente>();
  private readonly frecuencias = new Map<string, Map<string, number>>();
  private readonly documentosCon = new Map<string, number>();
  private readonly largo = new Map<string, number>();
  private readonly promedio: number;

  constructor(corpus: Corpus) {
    for (const f of corpus.fuentes) this.fuentes.set(f.id, f);
    let total = 0;
    for (const f of corpus.fragmentos) {
      this.porId.set(f.id, f);
      const titulo = terminos(f.titulo);
      const lista = [...titulo, ...titulo, ...titulo, ...terminos(`${f.capitulo} ${f.seccion} ${f.texto}`)];
      const tf = new Map<string, number>();
      for (const t of lista) tf.set(t, (tf.get(t) ?? 0) + 1);
      for (const t of tf.keys()) this.documentosCon.set(t, (this.documentosCon.get(t) ?? 0) + 1);
      this.frecuencias.set(f.id, tf);
      this.largo.set(f.id, lista.length);
      total += lista.length;
    }
    this.promedio = total / Math.max(1, corpus.fragmentos.length);
  }

  idf(termino: string): number {
    const n = this.documentosCon.get(termino) ?? 0;
    return Math.log(1 + (this.porId.size - n + 0.5) / (n + 0.5));
  }

  contiene(fragmentoId: string, termino: string): boolean {
    return this.frecuencias.get(fragmentoId)?.has(termino) ?? false;
  }

  puntuar(fragmentoId: string, pesos: Map<string, number>): number {
    const tf = this.frecuencias.get(fragmentoId);
    if (!tf) return 0;
    const norma = K1 * (1 - B + (B * (this.largo.get(fragmentoId) ?? 0)) / this.promedio);
    let puntos = 0;
    for (const [t, peso] of pesos) {
      const n = tf.get(t);
      if (n) puntos += (peso * this.idf(t) * n * (K1 + 1)) / (n + norma);
    }
    return puntos;
  }

  buscar(pesos: Map<string, number>, limite = 8): Resultado[] {
    const salida: Resultado[] = [];
    for (const fragmento of this.porId.values()) {
      const puntos = this.puntuar(fragmento.id, pesos);
      if (puntos > 0) salida.push({ fragmento, puntos });
    }
    return salida.sort((a, b) => b.puntos - a.puntos).slice(0, limite);
  }
}
