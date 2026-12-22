import { responder, type Indice } from "./agente";

export interface Caso { pregunta: string; espera: string[]; tambien?: string[] }

export function evaluar(indice: Indice, casos: Caso[]) {
  const r = { primera: 0, alguna: 0, conRespuesta: 0, abstenciones: 0, sinRespuesta: 0, fallos: [] as (Caso & { obtuvo: string[] })[] };
  for (const caso of casos) {
    const obtuvo = responder(indice, caso.pregunta).citas.map((c) => c.fragmentoId);
    let bien: boolean;
    if (caso.espera.length === 0) {
      r.sinRespuesta++;
      bien = obtuvo.length === 0;
      if (bien) r.abstenciones++;
    } else {
      r.conRespuesta++;
      bien = caso.espera.includes(obtuvo[0]);
      if (bien) r.primera++;
      const todas = obtuvo.some((id) => caso.espera.includes(id)) && (caso.tambien ?? []).every((id) => obtuvo.includes(id));
      if (todas) r.alguna++;
      bien &&= todas;
    }
    if (!bien) r.fallos.push({ ...caso, obtuvo });
  }
  return r;
}
