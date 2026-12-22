import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerIndice } from "@/lib/indice";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return obtenerIndice().corpus.fuentes.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: obtenerIndice().buscador.fuentes.get((await params).id)?.titulo };
}

export default async function Documento({ params }: Props) {
  const { id } = await params;
  const { corpus, buscador } = obtenerIndice();
  const fuente = buscador.fuentes.get(id);
  if (!fuente) notFound();
  const articulos = corpus.fragmentos.filter((f) => f.fuenteId === id);
  return (
    <main className="lectura">
      <p><Link href="/documentos">Todos los documentos</Link></p>
      <h1>{fuente.titulo}</h1>
      <p>Vigencia: {fuente.vigencia}. Documento ficticio.</p>
      {articulos.map((a, i) => (
        <div key={a.id}>
          {a.capitulo !== articulos[i - 1]?.capitulo && <h2>{a.capitulo}</h2>}
          <section id={a.ancla} className="articulo">
            <h3>{a.seccion}. {a.titulo}</h3>
            <p>{a.texto}</p>
          </section>
        </div>
      ))}
    </main>
  );
}
