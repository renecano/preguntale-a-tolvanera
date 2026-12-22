import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import corpusJson from "@/data/corpus.json";
import desarrollo from "@/data/evaluacion.json";
import reserva from "@/data/evaluacion-reserva.json";
import { crearIndice, dividir, responder } from "@/lib/agente";
import { resolverMarcas } from "@/lib/citas";
import { leerDocumento } from "@/lib/documentos";
import { evaluar } from "@/lib/evaluacion";
import { oraciones, raiz } from "@/lib/texto";
import type { Corpus } from "@/lib/tipos";

const corpus = corpusJson as Corpus;
const indice = crearIndice(corpus);

describe("documentos", () => {
  it("el índice guardado corresponde a los documentos", () => {
    const leidos = readdirSync("documentos").sort().map((n) => leerDocumento(n.replace(".md", ""), readFileSync(`documentos/${n}`, "utf8")));
    expect(corpus).toEqual({ fuentes: leidos.map((d) => d.fuente), fragmentos: leidos.flatMap((d) => d.fragmentos) });
  });
  it("cada artículo citado por otro existe en su documento", () => {
    for (const f of corpus.fragmentos) for (const m of f.texto.matchAll(/artículo (\d+\.\d+)/g)) {
      expect(corpus.fragmentos.some((x) => x.fuenteId === f.fuenteId && x.seccion === `Artículo ${m[1]}`), `${f.id} cita ${m[1]}`).toBe(true);
    }
  });
  it("rechaza artículos repetidos y encabezados incompletos", () => {
    const base = "---\ntitulo: A\ntipo: proceso\nvigencia: 2027\n---\n## C\n\n### 1.1 Uno\nTexto.\n";
    expect(() => leerDocumento("a", base + "\n### 1.1 Otra vez\nTexto.\n")).toThrow(/repetido/);
    expect(() => leerDocumento("a", base.replace("vigencia: 2027\n", ""))).toThrow(/vigencia/);
  });
});

describe("texto", () => {
  it("iguala variantes de una palabra", () => {
    expect(new Set(["renovar", "renovación", "renovado"].map((p) => raiz(p.normalize("NFD").replace(/[\u0300-\u036f]/g, "")))).size).toBe(1);
  });
  it("separa oraciones sin perder caracteres", () => {
    for (const f of corpus.fragmentos) expect(oraciones(f.texto).join("")).toBe(f.texto);
  });
});

describe("respuestas", () => {
  it("toda cita es copia literal del artículo y enlaza a su ancla", () => {
    for (const { pregunta } of [...desarrollo, ...reserva]) for (const c of responder(indice, pregunta).citas) {
      const f = corpus.fragmentos.find((x) => x.id === c.fragmentoId)!;
      expect(c.textual.length).toBeGreaterThan(0);
      expect(f.texto).toContain(c.textual);
      expect(c.url).toBe(`/documentos/${f.fuenteId}#${f.ancla}`);
    }
  });
  it("separa dos dudas y responde ambas", () => {
    const pregunta = "¿Cuántas faltas puedo tener y cómo pido una beca?";
    expect(dividir(pregunta)).toHaveLength(2);
    expect(responder(indice, pregunta).citas.map((c) => c.fuenteId)).toEqual(expect.arrayContaining(["reglamento-academico", "becas"]));
  });
  it.each(["cómo se pide", "cuánto tarda", "cuándo es", "qué cuesta", "cuáles son", "dónde es"])("separa la segunda duda: %s", (inicio) => {
    expect(dividir(`¿Qué necesito para titularme y ${inicio} el título?`)).toHaveLength(2);
  });
  it("responde las dos partes del ejemplo de la portada", () => {
    const ids = responder(indice, "¿Qué necesito para titularme y cuánto tarda el título?").citas.map((c) => c.fragmentoId);
    expect(ids).toEqual(expect.arrayContaining(["titulacion-servicio-4-1", "titulacion-servicio-4-3"]));
  });
  it("se abstiene si los documentos no lo dicen", () => {
    const r = responder(indice, "¿Hay alberca en la universidad?");
    expect(r).toMatchObject({ encontrada: false, citas: [] });
  });
  it("une los artículos que se citan entre sí", () => {
    expect(indice.grafo.vecinos("reglamento-academico-3-6")).toContain("reglamento-academico-2-4");
  });
  it("no baja de la calidad medida", () => {
    const d = evaluar(indice, desarrollo);
    const r = evaluar(indice, reserva);
    expect(d.alguna / d.conRespuesta).toBeGreaterThanOrEqual(0.95);
    expect(d.abstenciones).toBe(d.sinRespuesta);
    expect(r.alguna / r.conRespuesta).toBeGreaterThanOrEqual(0.8);
  });
});

describe("marcas del modelo", () => {
  it("numera las citas válidas y quita las inventadas", () => {
    const r = resolverMarcas(indice, "Hasta siete [[reglamento-academico-2-1]]. Falso [[inventado-9]].", new Set(["reglamento-academico-2-1"]), new Set(["falt"]));
    expect(r?.redaccion).toBe("Hasta siete [1]. Falso.");
    expect(r?.citas).toHaveLength(1);
  });
  it("rechaza artículos reales que el modelo no consultó", () => {
    expect(resolverMarcas(indice, "Dato [[becas-3-1]].", new Set(), new Set())).toBeNull();
  });
});
