import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/schibsted-grotesk";
import "./estilos.css";

export const metadata: Metadata = {
  title: { default: "Pregúntale a Tolvanera", template: "%s | Pregúntale a Tolvanera" },
  description: "Dudas de estudiantes respondidas con la cita exacta del reglamento. Demostración con una universidad ficticia.",
};

export default function Marco({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX">
      <body>
        <header className="cabecera">
          <Link href="/" className="marca">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 7h22M8 13h17M11 19h9M14 25h3" /></svg>
            Pregúntale a Tolvanera
          </Link>
          <nav><Link href="/documentos">Documentos</Link></nav>
        </header>
        {children}
        <footer className="pie">
          La Universidad Tolvanera no existe. Sus reglamentos, becas, planes y fechas se inventaron para esta demostración.
        </footer>
      </body>
    </html>
  );
}
