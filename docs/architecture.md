# Architecture and local data

## Local request flow

The browser talks to the Next.js server on the same host. Next.js calls the configured Ollama HTTP API. With the default `OLLAMA_BASE_URL`, both services run on the same computer at `127.0.0.1:11434`. A phone connects to Next.js over the local Wi-Fi or hotspot; it does not connect to Ollama directly and does not run model inference.

The app's own network requests are to same-origin API routes and the configured Ollama address. Project npm scripts set `NEXT_TELEMETRY_DISABLED=1`; the Docker build and runtime also disable Next.js telemetry. The QR code is generated locally by the installed `qrcode` package. Package installation, Docker image acquisition, and Ollama model downloads are setup-time activities and can be completed before moving the host offline. Optional microphone recognition and speech playback are provided by the browser/operating system; whether a particular device uses an online speech service is outside this app's control.

## Source layout

| Path | Responsibility |
| --- | --- |
| `src/app/page.tsx` | Creates shared state and composes the interface components. |
| `src/components/Sidebar.tsx` | Chat list, new chat, delete, and phone drawer. |
| `src/components/Header.tsx` | Model, context, memory/skills entry points, export, and connection status. |
| `src/components/MessageList.tsx` | Empty state, message history, markdown, variants, copy, download, and read aloud. |
| `src/components/Composer.tsx` | Text input, image/file attach, voice input, send, and stop. |
| `src/components/CodeBlock.tsx`, `Icon.tsx` | Markdown code rendering and shared SVG icons. |
| `src/components/MemoryModal.tsx`, `SkillsModal.tsx`, `PhoneLinkModal.tsx` | Memory, skill, and local phone connection interfaces. |
| `src/hooks/useStudioStorage.ts` | Loads and persists chats, memories, skills, and the active chat preference. |
| `src/hooks/useChatStream.ts` | Sends prompts, streams replies, handles variants, cancellation, and saves completed output. |
| `src/hooks/useModels.ts`, `useVoice.ts` | Ollama model selection and browser speech input/output. |
| `src/lib/types.ts`, `export.ts`, `rag.ts`, `modelCapabilities.ts` | Shared data types, export helpers, document chunking/search, and model capability checks. |
| `src/app/api/models/route.ts` | Reads installed models from Ollama `/api/tags`. |
| `src/app/api/chat/route.ts` | Proxies chat requests and streamed responses to Ollama `/api/chat`. |
| `src/app/api/rag/route.ts` | Extracts document text and calls Ollama embeddings for local search. |
| `src/app/api/storage/route.ts` | Reads and writes persistent app JSON files. |
| `src/app/api/uploads/route.ts`, `src/app/api/uploads/[filename]/route.ts` | Accept uploaded images and serve the saved files under `data/uploads/`. |
| `src/app/api/network/route.ts` | Reports the server process's interface addresses for the phone QR/link dialog. In Docker, edit the QR link to use the host's LAN address. |
| `src/app/api/show/route.ts` | Reads model metadata from Ollama `/api/show`. |

## Data and persistence

The storage API writes these files under `data/` in the app's working directory:

| File | Contents |
| --- | --- |
| `data/chats.json` | Chat messages, image references, and response variants. |
| `data/memories.json` | User memories. |
| `data/skills.json` | Custom skills and enabled state. |
| `data/uploads/` | Uploaded PNG/JPEG files referenced by chats. |

The selected model and active chat ID are browser-local preferences. In Docker, `./data` is mounted at `/app/data`; keep that host directory to preserve chats and uploads through container replacement. Back up `data/` while the app is stopped or after a save has completed. There is no automatic retention limit; disk space is the practical limit.

The storage API writes JSON through temporary files and keeps `.bak` copies. Treat the host's `data/` directory as private. Do not commit it, `.env`, or `.env.local`.

## Network and offline behavior

- The app's default Ollama destination is `http://127.0.0.1:11434`. `OLLAMA_BASE_URL` can point to a different reachable Ollama server.
- Prompts, uploaded document chunks, and images are sent to that configured Ollama server. A remote Ollama server receives them; use the default for same-host local inference.
- Phone access requires only local routing between the phone and host. Internet and cellular data are not needed when software, dependencies, Docker images, and models are already installed.
- The UI has no authentication and local HTTP is not encrypted. Bind it to localhost for host-only use, or use a trusted Wi-Fi/hotspot network for phone access. Do not expose it through a public port forward.
- Image analysis requires a vision-capable installed model. Document upload/search requires the `nomic-embed-text` embedding model to be installed on the configured Ollama server.

## Development notes

Use Node.js 20.9 or newer. The project uses Next.js 16 and Tailwind CSS 4. Read the installed guides in `node_modules/next/dist/docs/` before changing Next.js conventions. The production build uses standalone output. For a local LAN session, `npm run dev:lan` or `npm run start:lan` binds the server to all host interfaces; firewall and client-isolation settings still apply.
