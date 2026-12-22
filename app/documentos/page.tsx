import type { Metadata } from "next";
import Link from "next/link";
import { obtenerIndice } from "@/lib/indice";

export const metadata: Metadata = { title: "Documentos" };

export default function Documentos() {
  const { corpus } = obtenerIndice();
  return (
    <main className="lectura">
      <h1>Documentos</h1>
      <p>Todas las respuestas salen de estos textos ficticios.</p>
      <ul className="lista">
        {corpus.fuentes.map((f) => (
          <li key={f.id}>
            <Link href={`/documentos/${f.id}`}>{f.titulo}</Link>
            <span>{corpus.fragmentos.filter((x) => x.fuenteId === f.id).length} artículos. {f.vigencia}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
