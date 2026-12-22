import { CONCEPTOS, type Concepto } from "./conceptos";
import { normalizar } from "./texto";
import type { Corpus, Fragmento } from "./tipos";

const conMargen = (t: string) => ` ${normalizar(t).replace(/[^a-z0-9]+/g, " ").trim()} `;

function menciona(texto: string, frases: string[]): boolean {
  return frases.some((f) => texto.includes(conMargen(f)));
}

export function conceptosDePregunta(pregunta: string): Concepto[] {
  const t = conMargen(pregunta);
  return CONCEPTOS.filter((c) => menciona(t, [...c.alias, ...c.oficial]));
}

/**
 * Grafo de dos capas. Los fragmentos se unen a los conceptos que mencionan y a los artículos
 * que citan por número; dos conceptos quedan unidos cuando comparten fragmentos.
 */
export class Grafo {
  readonly conceptosDe = new Map<string, string[]>();
  /** Conceptos que dan título al artículo: de eso trata, no solo lo menciona. */
  readonly temasDe = new Map<string, string[]>();
  readonly fragmentosDe = new Map<string, string[]>();
  private readonly referencias = new Map<string, Set<string>>();
  private readonly peso = new Map<string, Map<string, number>>();

  constructor(corpus: Corpus) {
    const porSeccion = new Map<string, Fragmento[]>();
    for (const f of corpus.fragmentos) {
      if (f.seccion) {
        const k = `${f.fuenteId}|${normalizar(f.seccion)}`;
        porSeccion.set(k, [...(porSeccion.get(k) ?? []), f]);
      }
      const t = conMargen(`${f.titulo} ${f.texto}`);
      const ids = CONCEPTOS.filter((c) => menciona(t, [...c.oficial, c.nombre])).map((c) => c.id);
      this.conceptosDe.set(f.id, ids);
      const titulo = conMargen(f.titulo);
      this.temasDe.set(f.id, CONCEPTOS.filter((c) => menciona(titulo, [...c.oficial, c.nombre])).map((c) => c.id));
      for (const id of ids) this.fragmentosDe.set(id, [...(this.fragmentosDe.get(id) ?? []), f.id]);
      for (const a of ids) for (const b of ids) if (a !== b) {
        const fila = this.peso.get(a) ?? new Map<string, number>();
        fila.set(b, (fila.get(b) ?? 0) + 1);
        this.peso.set(a, fila);
      }
    }
    for (const f of corpus.fragmentos) {
      for (const m of f.texto.matchAll(/art[ií]culos?\s+((?:\d{1,3}(?:\.\d{1,3})?(?:\s*(?:,|y|o|al?)\s*)?)+)/gi)) {
        for (const n of m[1].match(/\d{1,3}(?:\.\d{1,3})?/g) ?? []) {
          for (const destino of porSeccion.get(`${f.fuenteId}|articulo ${n}`) ?? []) {
            if (destino.id !== f.id) { this.unir(f.id, destino.id); this.unir(destino.id, f.id); }
          }
        }
      }
    }
  }

  private unir(a: string, b: string) {
    this.referencias.set(a, (this.referencias.get(a) ?? new Set()).add(b));
  }

  /** Artículos que este fragmento cita o que lo citan. */
  vecinos(fragmentoId: string): string[] {
    return [...(this.referencias.get(fragmentoId) ?? [])];
  }

  conceptosCercanos(conceptoId: string, cuantos = 3): string[] {
    return [...(this.peso.get(conceptoId) ?? [])].sort((a, b) => b[1] - a[1]).slice(0, cuantos).map(([id]) => id);
  }

  get aristas(): number {
    let n = 0;
    for (const s of this.referencias.values()) n += s.size;
    return n / 2;
  }
}
