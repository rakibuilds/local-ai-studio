# Local AI Studio

![Local AI Studio banner](public/banner.png)

A local-first Next.js chat interface for models served by Ollama. The app discovers installed chat models, streams responses, and stores conversations, memories, and custom skills on the machine running Next.js.

Ollama runs the model inference. This app does not train models or include model weights. You choose and download models separately. Chat and image understanding stay on the configured Ollama server; connecting to a remote server sends prompts and attachments to that server.

## Features

- Responsive chat UI for desktop and mobile browsers.
- Installed Ollama model selection and streaming replies.
- Context choices from 4K through 256K tokens.
- Optional PNG/JPEG image attachments for compatible vision models.
- Text and selectable-text PDF uploads with optional semantic document search.
- Locally stored chat history, persistent Memory, and custom Skills.
- Copy and export for conversations and code blocks.
- Docker setup for host Ollama or a bundled Ollama service.

## Context and hardware

The context menu has 4K, 8K, 16K, 32K, 64K, 128K, and 256K options. The chosen value is sent to Ollama as `num_ctx`. The model and Ollama runtime must support that value, and enough memory must be available. Larger context can use substantially more RAM or VRAM and can reduce speed. Start small, especially on a laptop. See [Ollama's context guide](https://docs.ollama.com/context-length).

| System starting point | Model size to try | Context to try |
| --- | --- | --- |
| 4 GB RAM laptop | 0.5B–1B quantized | 4K |
| 8 GB RAM laptop | 1B–3B quantized | 4K–8K |
| 16 GB RAM computer | 3B–8B quantized | 8K–16K |
| 32 GB RAM or GPU workstation | Model that fits | 16K–32K |
| 64 GB+ workstation | Larger model that fits | 32K–64K |
| 128 GB+ workstation/server | Model with long-context support | 64K–256K |

These are rough starting points, not guarantees. Quantization, GPU VRAM, model architecture, and other running apps affect capacity. A 256K selector option does not mean every model or PC can run 256K.

## Start on Windows

Install Node.js 20.9+ and Ollama. From the project directory:

PowerShell:

```powershell
ollama pull qwen2.5-coder:7b
npm ci
npm run dev
```

macOS or Linux shell:

```bash
ollama pull qwen2.5-coder:7b
npm ci
npm run dev
```

Open <http://localhost:3000>. On lower-memory PCs, choose a smaller model, for example:

```powershell
ollama pull qwen2.5:0.5b
```

To use Ollama on another address, create `.env.local`:

```powershell
@'
OLLAMA_BASE_URL=http://192.168.1.20:11434
'@ | Set-Content -Encoding utf8 .env.local
```

Replace the example address with a URL reachable from the Next.js server, then restart Next.js.

## Use from a phone or tablet on your Wi-Fi or hotspot

The phone connects to the UI running on the computer. Ollama stays on the computer, so install and start Ollama only on that host. The phone does not need Node.js, Docker, Ollama, or a model download. Keep the host computer and phone on the same trusted Wi-Fi network, or connect the phone to the host computer's personal hotspot. The host and Ollama must stay running while you chat.

Start the UI with LAN access enabled:

```powershell
npm run dev:lan
```

```bash
npm run dev:lan
```

On the host computer, find its Wi-Fi or hotspot IPv4 address. On Windows, run `ipconfig` and use the IPv4 address under the active Wi-Fi or hotspot adapter. On macOS, use `ipconfig getifaddr en0` for Wi-Fi (or check System Settings → Network). On Linux, run `hostname -I` and use the address for the active Wi-Fi interface. Do not use `127.0.0.1` on the phone; that address points back to the phone itself.

On Android, open Chrome or another browser. On iPhone or iPad, open Safari. Enter:

```text
http://HOST-COMPUTER-IP:3000
```

For example, if the host address is `192.168.1.24`, open `http://192.168.1.24:3000`. The UI is local to your network; chat requests and uploaded files go from the phone to the host UI, then to the Ollama URL configured on that host. No public internet is needed on a local Wi-Fi network, though the host may need internet to download software or models.

If the page does not open, allow inbound TCP port 3000 on the host's private/local network firewall and make sure the router or hotspot allows devices to communicate with each other. Do not create a public router port-forward. Avoid public/shared Wi-Fi. This app has no login, and local HTTP traffic is not encrypted. On Windows, macOS, and Linux the `dev:lan` command is for development use; for a longer-running setup use Docker or `npm run build` followed by `npm run start:lan`.

## Image understanding

Choose **Image** in the chat composer to attach one PNG or JPEG image (up to 12 MB), then ask a question or send the image by itself. The selected Ollama model must support image input; a text-only model will return an Ollama error. Ollama's [vision guide](https://docs.ollama.com/capabilities/vision) describes compatible models and API behavior.

## Docker

For Docker Desktop with Ollama installed on the host:

```powershell
docker compose up -d --build
```

Open <http://localhost:3000>. Compose binds to localhost by default, uses `http://host.docker.internal:11434`, and persists app data in `./data`.

To open the Docker UI from phones on the same trusted Wi-Fi or hotspot, copy `.env.example` to `.env`, set `UI_BIND_ADDRESS=0.0.0.0`, restart with `docker compose up -d`, and open `http://HOST-COMPUTER-IP:3000` on the phone. See [mobile access](docs/mobile-access.md) for platform-specific network checks.

To run Ollama in a container too:

```powershell
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled up -d --build
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled exec ollama ollama pull qwen2.5:0.5b
```

See [Docker operations](docs/docker.md) for host addresses, LAN binding, volumes, and stop commands. The UI has no sign-in; only expose it on trusted networks.

## Document search

Uploading and searching text or text-based PDFs uses Ollama embeddings. Install the configured embedding model on the Ollama server:

```powershell
ollama pull nomic-embed-text
```

Scanned image PDFs need OCR first.

## Documentation and contributions

- [Project documentation index](docs/README.md)
- [Contributing guide](CONTRIBUTING.md)
- [Architecture and development notes](docs/architecture.md)
- [Ollama and hardware guide](docs/ollama-and-context.md)
- [Docker operations](docs/docker.md)
- [Mobile access over Wi-Fi and hotspots](docs/mobile-access.md)
