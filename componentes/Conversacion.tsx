"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Cita, Respuesta } from "@/lib/tipos";

const EJEMPLOS = [
  "Si repruebo una materia, ¿pierdo la beca?",
  "¿Cuántas veces puedo faltar a una clase?",
  "¿Puedo usar ChatGPT en mis tareas?",
  "¿Qué necesito para titularme y cuánto tarda el título?",
  "¿Hay alberca en la universidad?",
];

type Turno = { id: number; pregunta: string } & (
  | { estado: "buscando" }
  | { estado: "error"; mensaje: string }
  | { estado: "lista"; respuesta: Respuesta }
);

function Pasaje({ cita, numero }: { cita: Cita; numero: number }) {
  const inicio = cita.contexto.indexOf(cita.textual);
  return (
    <li className="pasaje" id={`cita-${cita.fragmentoId}`}>
      <p className="origen">
        <span className="numero">{numero}</span>
        <span><strong>{cita.seccion}. {cita.titulo}</strong><br />{cita.documento}</span>
      </p>
      <blockquote>
        {cita.contexto.slice(0, inicio)}
        <mark>{cita.textual}</mark>
        {cita.contexto.slice(inicio + cita.textual.length)}
      </blockquote>
      {/* Pestaña nueva: conserva la conversación, y la carga completa activa el resaltado de :target. */}
      <a href={cita.url} target="_blank">Ver el artículo en su documento</a>
    </li>
  );
}

function Contenido({ r }: { r: Respuesta }) {
  return (
    <>
      {!r.encontrada && (
        <p className="sin-respuesta">
          No encontré la respuesta en los documentos. Prueba con otras palabras o <Link href="/documentos">revisa la lista de documentos</Link>.
        </p>
      )}
      {r.redaccion && <p className="redaccion">{r.redaccion}</p>}
      {r.citas.length > 0 && (
        <ol className="pasajes">{r.citas.map((c, i) => <Pasaje key={c.fragmentoId} cita={c} numero={i + 1} />)}</ol>
      )}
      <details className="pasos">
        <summary>Cómo lo busqué</summary>
        <ol>{r.pasos.map((p, i) => <li key={i}><b>{p.accion}</b> {p.detalle}</li>)}</ol>
        {r.conceptos.length > 0 && <p>Temas reconocidos: {r.conceptos.join(", ")}.</p>}
      </details>
    </>
  );
}

export function Conversacion({ documentos, articulos }: { documentos: number; articulos: number }) {
  const [texto, setTexto] = useState("");
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const siguiente = useRef(1);
  const ultimo = useRef<HTMLElement>(null);
  const ocupado = turnos.some((t) => t.estado === "buscando");

  useEffect(() => { ultimo.current?.scrollIntoView({ block: "start" }); }, [turnos.length]);

  async function preguntar(pregunta: string) {
    const limpia = pregunta.trim();
    if (limpia.length < 3 || ocupado) return;
    const id = siguiente.current++;
    setTexto("");
    setTurnos((t) => [...t, { id, pregunta: limpia, estado: "buscando" }]);
    let final: Turno;
    try {
      const res = await fetch("/api/preguntar", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pregunta: limpia }),
      });
      const datos = await res.json();
      final = res.ok
        ? { id, pregunta: limpia, estado: "lista", respuesta: datos }
        : { id, pregunta: limpia, estado: "error", mensaje: datos.error };
    } catch {
      final = { id, pregunta: limpia, estado: "error", mensaje: "No hubo conexión con el servidor. Vuelve a enviar la pregunta." };
    }
    setTurnos((t) => t.map((x) => (x.id === id ? final : x)));
  }

  const enviar = (e: FormEvent) => { e.preventDefault(); void preguntar(texto); };

  return (
    <main className={turnos.length ? "charla" : "charla vacia"}>
      {turnos.length === 0 && (
        <section className="portada">
          <h1>El reglamento ya lo dice. <mark>Aquí está dónde.</mark></h1>
          <p>
            Pregunta como hablas. Busco en {documentos} documentos y {articulos} artículos de la Universidad Tolvanera,
            y te muestro el texto exacto que responde.
          </p>
        </section>
      )}
      <div aria-live="polite">
        {turnos.map((t, i) => (
          <article key={t.id} className="turno" ref={i === turnos.length - 1 ? ultimo : undefined}>
            <h2>{t.pregunta}</h2>
            {t.estado === "buscando" && <p className="buscando">Buscando en los documentos…</p>}
            {t.estado === "error" && <p className="sin-respuesta">{t.mensaje}</p>}
            {t.estado === "lista" && <Contenido r={t.respuesta} />}
          </article>
        ))}
      </div>
      <form onSubmit={enviar} className="entrada">
        <label htmlFor="pregunta">Tu pregunta</label>
        <div>
          <input id="pregunta" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={400}
            placeholder="Escribe tu duda" autoComplete="off" />
          <button disabled={ocupado || texto.trim().length < 3}>Preguntar</button>
        </div>
      </form>
      {turnos.length === 0 && (
        <ul className="ejemplos" aria-label="Preguntas de ejemplo">
          {EJEMPLOS.map((e) => <li key={e}><button onClick={() => void preguntar(e)}>{e}</button></li>)}
        </ul>
      )}
    </main>
  );
}
