# Architecture and development notes

## What this project is

Local AI Studio is a Next.js App Router interface for Ollama. The Next.js server calls the Ollama HTTP API. The browser does not connect directly to Ollama, so the Ollama URL is configured on the server.

This project is an interface and integration layer. It does not train models or bundle model weights.

## Main files

| Path | Responsibility |
| --- | --- |
| `src/app/page.tsx` | Chat UI, model and context selection, history, memories, skills, image attachment, document upload, and stream reader. |
| `src/app/layout.tsx` | Root document and metadata. |
| `src/app/globals.css` | Tailwind import and global CSS variables. |
| `src/app/favicon.ico` | App favicon. |
| `src/app/api/models/route.ts` | Reads installed models from Ollama `/api/tags`. |
| `src/app/api/chat/route.ts` | Adds system/document context and proxies streamed requests to Ollama `/api/chat`. |
| `src/app/api/rag/route.ts` | Extracts text, requests embeddings, and ranks document chunks. |
| `src/app/api/storage/route.ts` | Reads and writes app data in `data/studio.json`. |
| `src/lib/rag.ts` | Text chunking and cosine similarity helpers. |
| `next.config.ts` | Standalone output, allowed dev origins, and Tailwind Turbopack loader. |
| `Dockerfile` | Multi-stage standalone production image. |
| `docker-compose.yml` | UI container connected to host Ollama, with persistent app data. |
| `docker-compose.bundled.yml` | Compose override connecting the UI to bundled Ollama. |

## Request flow

1. The browser loads installed model names from `/api/models`.
2. A chat request sends message history, selected model, system instructions, optional document context, and `numCtx` to `/api/chat`.
3. PNG/JPEG attachments are kept in the local chat record and sent to Ollama as base64 image data in the message `images` array.
4. The route sends `num_ctx` to Ollama and passes Ollama's newline-delimited JSON stream back to the browser.
5. The browser reads the stream and appends generated text to the active assistant message.
6. Chat, memory, skill, and attached image data is saved through `/api/storage` to `data/studio.json`.

Every Ollama route reads `OLLAMA_BASE_URL` at request time. Without it, the default is `http://127.0.0.1:11434`.

## Runtime data and privacy

- Chat history, memories, skills, and attached image data are stored locally in `data/studio.json`.
- Uploaded document text and embeddings are sent to the configured Ollama server. Treat a remote Ollama server as a separate machine that receives those requests.
- Keep `.env` and `.env.local` private. Do not commit credentials, downloaded model weights, or private chat data.
- The UI has no authentication. Keep it on localhost or a trusted network unless access control is added.
- Image understanding requires a vision-capable Ollama model. Text-only models cannot analyze image attachments.
- Image and video generation are not built into this app. Future generation integrations need an explicitly configured local backend and model workflow.

## Development and validation

Use Node.js 20.9 or newer. Install locked dependencies with `npm ci`, then run `npm run dev`. Before shipping app or deployment changes, run:

```powershell
npm run build
git diff --check
```

This project uses Next.js 16 and Tailwind CSS 4. Check installed guides under `node_modules/next/dist/docs/` before changing Next.js APIs or conventions.

## Change guidance

- Keep Ollama calls on the server and read `OLLAMA_BASE_URL` in every route that calls Ollama.
- Preserve chat streaming; Ollama returns newline-delimited JSON.
- If changing context options, update the selector and explain hardware limits in the root README and CONTRIBUTING.md.
- If changing attachment persistence or request shape, update both the chat UI and `/api/chat`, and document storage implications.
- If adding persistent state, update `/api/storage`, validate its shape, and document whether it belongs in the `data` volume.
- If changing Docker runtime files, check host-connected and bundled Compose configurations.
- Keep quick setup in the root README, technical reference in `docs/`, and contributor workflow in CONTRIBUTING.md.
