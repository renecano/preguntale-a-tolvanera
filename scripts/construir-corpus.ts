import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { leerDocumento } from "../lib/documentos";

const documentos = readdirSync("documentos").filter((n) => n.endsWith(".md")).sort()
  .map((n) => leerDocumento(n.replace(/\.md$/, ""), readFileSync(`documentos/${n}`, "utf8")));
const corpus = { fuentes: documentos.map((d) => d.fuente), fragmentos: documentos.flatMap((d) => d.fragmentos) };
writeFileSync("data/corpus.json", JSON.stringify(corpus, null, 1) + "\n");
console.log(`${corpus.fuentes.length} documentos, ${corpus.fragmentos.length} artículos.`);
