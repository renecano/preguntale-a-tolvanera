import { Conversacion } from "@/componentes/Conversacion";
import { obtenerIndice } from "@/lib/indice";

export default function Inicio() {
  const { corpus } = obtenerIndice();
  return <Conversacion documentos={corpus.fuentes.length} articulos={corpus.fragmentos.length} />;
}
