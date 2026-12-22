# Pregúntale a Tolvanera

Un asistente que responde dudas de estudiantes con la cita exacta del reglamento. Si los documentos no lo dicen, lo admite.

**La Universidad Tolvanera no existe.** Sus reglamentos, becas, planes de estudio y fechas se escribieron para esta demostración y no describen a ninguna institución real.

**[Abrir la demo](https://preguntale-a-tolvanera.vercel.app)**

![Respuesta con dos artículos del reglamento de becas subrayados](docs/respuesta.png)

## Probarlo

Necesitas Node 20.9 o posterior.

```bash
npm install
npm run dev
```

Abre http://localhost:3000. No hace falta ninguna clave ni base de datos.

## Cómo busca

1. **Planea.** Si la pregunta trae varias dudas, las separa.
2. **Busca.** Ordena los 106 artículos con BM25, una medida de coincidencia de palabras.
3. **Amplía.** Reconoce temas en lenguaje de estudiante ("troné", "me corren") y añade las palabras que usa el reglamento.
4. **Sigue el grafo.** Si ningún artículo cubre la pregunta, revisa los que se citan entre sí y los del mismo tema.
5. **Decide.** Cita los artículos que cubren la pregunta, o contesta que no encontró la respuesta.

"Cómo lo busqué", debajo de cada respuesta, muestra estos pasos. Es una versión pequeña de GraphRAG y de RAG agéntico: los temas y sinónimos del grafo están escritos a mano en `lib/conceptos.ts`, no los extrae un modelo.

## Modo con Claude (opcional)

Con `ANTHROPIC_API_KEY`, Claude decide qué buscar y redacta la respuesta. **Cada pregunta se cobra a tu cuenta de Anthropic**, y la ruta no limita el número de peticiones: pon un tope de gasto antes de publicarla con clave.

El servidor descarta las citas a artículos que Claude no consultó. Si no queda ninguna válida, responde con las citas textuales. Copia `.env.example` a `.env.local` para configurarlo.

Este modo está probado con un cliente simulado, no con la API real.

## Calidad

`npm run evaluar` compara las respuestas con dos listas de preguntas:

| Lista | Primera cita correcta | Artículo correcto entre las citas | Se abstuvo cuando debía |
| --- | --- | --- | --- |
| Desarrollo (73) | 55 de 58 | 58 de 58 | 15 de 15 |
| Reserva (32) | 20 de 25 | 21 de 25 | 6 de 7 |

La lista de desarrollo sirvió para ajustar el buscador, así que su resultado es optimista. La de reserva se acerca más a lo que verá una persona nueva, aunque hubo un ajuste general después de verla por primera vez (antes daba 19, 21 y 6). Los fallos vienen casi siempre de palabras que el grafo no conoce, como "club" por "grupo estudiantil".

## Cambiar los documentos

Edita los archivos de `documentos/` y ejecuta `npm run corpus`. Cada artículo empieza con `### 2.1 Título` y se convierte en una unidad citable.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de documentos, citas, respuestas y API |
| `npm run typecheck` | Revisión de tipos |
| `npm run evaluar` | Mide la calidad de las respuestas |
| `npm run corpus` | Reconstruye `data/corpus.json` |
| `npm run build` | Compila para producción |

## Desplegar

Cada cambio en `main` se publica en Vercel. Para tu propia copia, [importa el repositorio](https://vercel.com/new) y acepta los valores por defecto. No necesita variables de entorno.
