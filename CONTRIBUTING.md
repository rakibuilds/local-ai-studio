# Contributing to Local AI Studio

Local AI Studio is a Next.js interface for Ollama. The UI and inference can run on a computer you own, with a phone connecting over a local Wi-Fi or hotspot network. See the [README](README.md) for the offline setup and [architecture notes](docs/architecture.md) for data flow and source ownership.

## Set up a development host

Install Node.js 20.9 or newer and Ollama. With internet access, clone the repository and install its locked dependencies and one chat model:

```powershell
git clone <YOUR-REPOSITORY-URL>
Set-Location ollama-custom-ui
npm ci
ollama pull qwen2.5:0.5b
npm run dev
```

After dependencies and models are installed, running the app and chatting with local Ollama do not require internet. Add `nomic-embed-text` with `ollama pull nomic-embed-text` if you are working on document search.

For phone testing, run `npm run dev:lan`, connect the phone and host to the same trusted network, and open the host's Wi-Fi/hotspot address at port 3000. Do not expose the unauthenticated app on public networks.

## Source responsibilities

- Keep `src/app/page.tsx` as the composition point.
- Put visible UI sections in `src/components/` and persistent/request/browser behaviors in `src/hooks/`.
- Keep shared types and browser-safe helpers in `src/lib/`.
- Keep Ollama calls in server routes under `src/app/api/`; use `OLLAMA_BASE_URL` rather than calling Ollama from browser code.
- Keep app data under `data/` and update storage and architecture docs when its format changes.
- If changing a Next.js API or convention, read the matching installed guide in `node_modules/next/dist/docs/` first.

## Verify a change

Run the checks relevant to the change. TypeScript and whitespace checks:

```powershell
npx.cmd tsc --noEmit
git diff --check
```

For production/runtime changes, also build and inspect startup behavior:

```powershell
npm run build
npm run start
```

For Docker changes, verify both the host-Ollama Compose setup and bundled profile. Never commit `.env`, `.env.local`, data files, uploaded images, model weights, or private chat history.
