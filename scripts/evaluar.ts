import corpus from "../data/corpus.json";
import desarrollo from "../data/evaluacion.json";
import reserva from "../data/evaluacion-reserva.json";
import { crearIndice } from "../lib/agente";
import { evaluar } from "../lib/evaluacion";
import type { Corpus } from "../lib/tipos";

const indice = crearIndice(corpus as Corpus);

for (const [nombre, casos] of [["Desarrollo", desarrollo], ["Reserva", reserva]] as const) {
  const r = evaluar(indice, casos);
  console.log(`\n== ${nombre} ==`);
  for (const f of r.fallos) console.log(`✗ ${f.pregunta}\n   esperaba ${f.espera.join(" o ") || "sin respuesta"}; obtuvo ${f.obtuvo.join(", ") || "sin respuesta"}`);
  console.log(`Primera cita correcta: ${r.primera}/${r.conRespuesta}`);
  console.log(`Artículo correcto entre las citas: ${r.alguna}/${r.conRespuesta}`);
  console.log(`Se abstuvo cuando debía: ${r.abstenciones}/${r.sinRespuesta}`);
}
