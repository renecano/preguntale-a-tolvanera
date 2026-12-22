const VACIAS = new Set(
  `a al algo algun alguna algunas alguno algunos ante antes aqui asi aun aunque cada como con contra cual cuales cuando
  cuanta cuantas cuanto cuantos de del desde donde dos el ella ellas ellos en entre era eran es esa esas ese eso esos esta
  estan estar estas este esto estos fue ha hace hacer haber hay han he la las le les lo los mas me mi mis mucho muy nada ni
  no nos o os otra otras otro otros para pero poder por porque pasa pasar puede pueden puedo pues que quien quienes quiero
  se sea sean ser si sido sin sobre solo son soy su sus tal tambien tan te tener tengo tiene tienen toda todas todo todos
  tu tus un una uno unos usted y ya yo dudas duda necesito debo debe deben saber dice dime sirve hola gracias favor
  hacen hago creo piden necesita necesitan queda quedo voy cosas
  universidad tolvanera institucion estudiante`.split(/\s+/),
);

const SUFIJOS = [
  "amientos", "imientos", "amiento", "imiento", "aciones", "iciones", "acion", "icion", "ciones", "cion", "siones", "sion",
  "adoras", "adores", "adora", "ador", "andose", "iendose", "ando", "iendo", "arse", "erse", "irse", "adas", "ados", "idas",
  "idos", "ada", "ado", "ida", "ido", "aron", "ieron", "aran", "ar", "er", "ir", "an", "en", "es", "as", "os", "a", "e",
  "o", "s",
];

export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Raíz ligera: basta para igualar "renovar", "renovación" y "renovado". */
export function raiz(palabra: string): string {
  if (/\d/.test(palabra)) return palabra;
  for (const sufijo of SUFIJOS) {
    if (palabra.endsWith(sufijo) && palabra.length - sufijo.length >= 3) return palabra.slice(0, -sufijo.length);
  }
  return palabra;
}

export function terminos(texto: string): string[] {
  const palabras = normalizar(texto).match(/[a-z0-9]+(?:\.[0-9]+)*/g) ?? [];
  return palabras.filter((p) => (p.length > 1 || /\d/.test(p)) && !VACIAS.has(p)).map(raiz);
}

/** Tramos literales del original; unirlos con "" devuelve el mismo texto. */
export function oraciones(texto: string): string[] {
  return texto.match(/[\s\S]*?(?:[.;:](?=\s+["“(¿]?[A-ZÁÉÍÓÚÑa-z0-9])\s+|$)/g)?.filter((o) => o.trim()) ?? [];
}

export function sinEspacios(texto: string): string {
  return texto.replace(/\s+/g, " ").trim();
}
