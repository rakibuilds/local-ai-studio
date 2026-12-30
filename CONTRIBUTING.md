# Contributing and building your local LLM setup

Thanks for helping improve Local LLM Studio. This repository provides a Next.js chat interface. Ollama is the local model server; contributors can use a small model on a laptop or a larger model on a workstation without changing the UI source.

## 1. Install the tools

On Windows, macOS, or Linux, install:

1. Node.js 20.9 or newer from <https://nodejs.org/>.
2. Ollama from <https://ollama.com/> for your operating system.
3. Git from <https://git-scm.com/download/win/> if cloning the repository.
4. Docker Desktop only if you want to run the Docker setup.

## 2. Get the source

Replace the placeholder with your fork or repository URL:

```powershell
git clone <YOUR-REPOSITORY-URL>
Set-Location ollama-custom-ui
```

If you already have the source, open PowerShell in its directory instead.

## 3. Choose and install an Ollama model

Start with a small model if you are unsure how much memory is available:

```powershell
ollama pull qwen2.5:0.5b
ollama list
```

For a stronger coding model on a machine with enough memory, use:

```powershell
ollama pull qwen2.5-coder:7b
ollama list
```

Ollama manages model downloads and local inference. Choose a quantized model that fits the computer. Keep extra RAM available for Windows and other applications. A GPU is optional; Ollama can use the CPU, while GPU acceleration depends on compatible hardware and drivers.

Required for document uploads and search:

```powershell
ollama pull nomic-embed-text
```

## 4. Run the app in development

From the repository root:

```powershell
npm ci
npm run dev
```

Use `npm run dev:lan` instead when phones or other computers on the same trusted network need access.

Open <http://localhost:3000>. The model menu should show models from `ollama list`. If Ollama is on another machine, create `.env.local` in the repository root with an address reachable from this PC:

```powershell
@'
OLLAMA_BASE_URL=http://192.168.1.20:11434
'@ | Set-Content -Encoding utf8 .env.local
```

Replace the example IP with the Ollama server's address, then restart `npm run dev`. Configure the Ollama server and firewall to allow the connection only on a trusted network.

## 5. Use from Android or iPhone/iPad

Keep Ollama and the UI on the host computer. Connect the phone/tablet and host to the same trusted Wi-Fi network, or connect the phone to the host's hotspot. Start `npm run dev:lan` or use Docker with `UI_BIND_ADDRESS=0.0.0.0`. Find the host computer's active Wi-Fi IPv4 address and open `http://HOST-IP:3000` in Chrome on Android or Safari on iOS/iPadOS. The phone needs only a modern browser; it does not run the model.

Allow inbound TCP port 3000 on the host's private network firewall if prompted. Do not forward the port on your router or use this unauthenticated app on public Wi-Fi. More host-specific steps are in [mobile access](docs/mobile-access.md).

## 6. Build the production app

```powershell
npm run build
npm run start
```

Open <http://localhost:3000>. `next.config.ts` emits standalone output for Docker as well.

## 7. Run with Docker

### Use Ollama installed on the host PC

Ensure Ollama is running, then:

```powershell
docker compose up -d --build
docker compose logs -f local-ai-studio
```

Open <http://localhost:3000>. The container uses `host.docker.internal:11434` to reach host Ollama. To point at another Ollama server, copy and edit `.env`:

```powershell
Copy-Item .env.example .env
notepad .env
docker compose up -d --build
```

### Run Ollama in Docker too

```powershell
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled up -d --build
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled exec ollama ollama pull qwen2.5:0.5b
```

Use a model suited to the host. This bundled configuration uses CPU by default. For GPU acceleration, host-installed Ollama is simpler; container GPU passthrough requires additional machine-specific setup.

Stop either setup with its matching `docker compose ... down` command. Chat data is in `data/`; bundled Ollama models are in the `ollama_data` volume.

## 8. Pick a context size

The UI has 4K, 8K, 16K, 32K, 64K, 128K, and 256K choices. Start at 4K on a low-memory laptop. Increase context when the model supports it and enough memory remains. Longer context increases memory use and may reduce generation speed. A 256K choice is not a promise that every model or computer can handle 256K. Read [Ollama's context length guide](https://docs.ollama.com/context-length) before configuring very large windows.

## 9. Analyze an image

The chat composer accepts one PNG or JPEG image up to 12 MB. Select an Ollama vision model, attach the image, then ask a question or send it by itself. Text-only models cannot analyze image attachments. Images are stored with local chat history in `data/studio.json`; remote Ollama receives the image when it is configured as the inference server.

Image and video generation are not included. They require a separate engine, model downloads, and hardware appropriate for that specific workflow. See [the hardware and context guide](docs/ollama-and-context.md) before planning an optional integration.

## 10. Make a change and send a contribution

Create a branch before editing:

```powershell
git switch -c my-change
```

Keep changes focused, match the existing TypeScript and styling conventions, and update README instructions if setup behavior changes. Before opening a pull request, run:

```powershell
npm run build
git diff --check
git status --short
```

Commit and push your branch, then open a pull request describing what changed and how you verified it:

```powershell
git add README.md CONTRIBUTING.md .dockerignore .env.example src next.config.ts Dockerfile docker-compose.yml docker-compose.bundled.yml package.json package-lock.json
git commit -m "Describe your change"
git push -u origin my-change
```

Only stage files related to your change. Do not commit `.env.local`, `.env` secrets, downloaded model weights, or private chat data from `data/studio.json`.
