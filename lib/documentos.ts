import type { Fragmento, Fuente, TipoFuente } from "./tipos";

/** Lee un documento en Markdown: `##` abre capítulo y `### 2.1 Título` abre artículo. */
export function leerDocumento(id: string, markdown: string): { fuente: Fuente; fragmentos: Fragmento[] } {
  const partes = markdown.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!partes) throw new Error(`${id}: falta el encabezado con título, tipo y vigencia.`);
  const datos = new Map(partes[1].split("\n").map((l) => {
    const corte = l.indexOf(":");
    return [l.slice(0, corte).trim(), l.slice(corte + 1).trim().replace(/^"|"$/g, "")] as const;
  }));
  const dato = (clave: string) => {
    const valor = datos.get(clave);
    if (!valor) throw new Error(`${id}: falta "${clave}" en el encabezado.`);
    return valor;
  };
  const fuente: Fuente = { id, titulo: dato("titulo"), tipo: dato("tipo") as TipoFuente, vigencia: dato("vigencia") };

  const fragmentos: Fragmento[] = [];
  let capitulo = "";
  for (const bloque of partes[2].split(/^(?=#{2,3} )/m)) {
    const [encabezado, ...cuerpo] = bloque.trim().split("\n");
    if (!encabezado) continue;
    if (encabezado.startsWith("## ")) { capitulo = encabezado.slice(3).trim(); continue; }
    const articulo = encabezado.match(/^### (\S+) (.+)$/);
    const texto = cuerpo.join(" ").replace(/\s+/g, " ").trim();
    if (!articulo || !texto) throw new Error(`${id}: artículo mal formado: ${encabezado}`);
    const clave = articulo[1].toLowerCase().replaceAll(".", "-");
    if (fragmentos.some((f) => f.ancla === `art-${clave}`)) throw new Error(`${id}: artículo repetido: ${articulo[1]}`);
    fragmentos.push({
      id: `${id}-${clave}`, fuenteId: id, titulo: articulo[2], capitulo, texto, ancla: `art-${clave}`,
      seccion: `${/^\d/.test(articulo[1]) ? "Artículo" : "Apartado"} ${articulo[1]}`,
    });
  }
  return { fuente, fragmentos };
}
