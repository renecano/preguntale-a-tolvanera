# Pregúntale a Tolvanera (Ask Tolvanera)

An assistant that answers students' questions with the exact citation from the regulations. If the documents don't say it, it admits so. The app and its documents are in Spanish.

**Universidad Tolvanera does not exist.** Its regulations, scholarships, study plans and dates were written for this demo and do not describe any real institution.

**[Open the demo](https://preguntale-a-tolvanera.vercel.app)**

![Answer with two articles of the scholarship regulations highlighted](docs/respuesta.png)

## Try it

You need Node 20.9 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No key or database is needed.

## How it searches

1. **Plan.** If the question contains several doubts, it splits them.
2. **Search.** It ranks the 106 articles with BM25, a word-matching score.
3. **Expand.** It recognizes topics in student slang ("troné" for failing, "me corren" for being expelled) and adds the words the regulations use.
4. **Follow the graph.** If no article covers the question, it checks the ones that cite each other and those on the same topic.
5. **Decide.** It cites the articles that cover the question, or replies that it did not find the answer.

"Cómo lo busqué" (how I searched), below each answer, shows these steps. It is a small version of GraphRAG and agentic RAG: the graph's topics and synonyms are written by hand in `lib/conceptos.ts`, not extracted by a model.

## Claude mode (optional)

With `ANTHROPIC_API_KEY`, Claude decides what to search for and writes the answer. **Every question is charged to your Anthropic account**, and the route does not limit the number of requests: set a spending cap before publishing it with a key.

The server discards citations to articles Claude did not consult. If no valid one remains, it answers with the verbatim citations. Copy `.env.example` to `.env.local` to configure it.

This mode is tested with a simulated client, not with the real API.

## Quality

`npm run evaluar` compares the answers with two lists of questions:

| List | First citation correct | Correct article among the citations | Abstained when it should |
| --- | --- | --- | --- |
| Development (73) | 55 of 58 | 58 of 58 | 15 of 15 |
| Held-out (32) | 20 of 25 | 21 of 25 | 6 of 7 |

The development list was used to tune the search, so its result is optimistic. The held-out one is closer to what a new person will see, although there was one general adjustment after looking at it for the first time (before that it scored 19, 21 and 6). The failures almost always come from words the graph doesn't know, such as "club" for "grupo estudiantil" (student group).

## Change the documents

Edit the files in `documentos/` and run `npm run corpus`. Each article starts with `### 2.1 Título` and becomes a citable unit.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Tests for documents, citations, answers and API |
| `npm run typecheck` | Type check |
| `npm run evaluar` | Measures the quality of the answers |
| `npm run corpus` | Rebuilds `data/corpus.json` |
| `npm run build` | Builds for production |

## Deploy

Every change to `main` is published on Vercel. For your own copy, [import the repository](https://vercel.com/new) and accept the defaults. It needs no environment variables.
