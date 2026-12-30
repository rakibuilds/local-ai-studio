# Local AI Studio

![Local AI Studio banner](public/banner.png)

> **New here?** Start with the [setup guide](SETUP.md). After running the app locally, open <http://localhost:3000/setup> for the visual walkthrough.

Local AI Studio is a browser chat app for [Ollama](https://ollama.com/). Run the app and model on a laptop, desktop, or server you own. A phone or tablet can connect through the same local Wi-Fi or hotspot network; it only needs a browser.

## Offline use

After the project dependencies and Ollama model files are installed, chat, image analysis, document search, saved history, and phone access work without public internet or mobile data. The app's npm scripts disable Next.js telemetry, and its QR code is generated locally.

Internet is only needed to get the project, install packages, download Docker images, and pull models. If the host has no internet, transfer the project/dependencies or built image and the model files to it first. Keep the phone and host on a local network that allows devices to reach one another; that network does not need internet access.

Optional voice input and read-aloud use browser/operating-system speech features. Their network behavior depends on the device and browser, so leave them unused if you need to ensure every part of the experience stays offline.

By default, Ollama runs on the same host at `http://127.0.0.1:11434`. If you configure `OLLAMA_BASE_URL` to another machine, that Ollama server receives prompts and attachments.

## Start on the host

Clone this repository to create the project folder, then open the written [setup guide](SETUP.md) for the screenshot walkthrough:

```powershell
git clone https://github.com/rakibuilds/local-ai-studio.git
cd local-ai-studio
```

The visual guide at `http://localhost:3000/setup` becomes available after dependencies are installed and the local server is running. Install Node.js 20.9 or newer and Ollama. Start Ollama's desktop app or service; if it is not running, use `ollama serve` in another terminal. From the cloned project folder, install dependencies and pull a model while internet is available:

```powershell
npm ci
ollama pull qwen2.5:0.5b
npm run dev
```

These commands also work in macOS and Linux terminals. Open <http://localhost:3000> on the host, select the model you pulled, and send your first message. The default Ollama address is local to this computer. `npm run dev` listens on all host interfaces so a phone can connect; keep the app on a trusted network and do not expose it publicly.

For a stronger or vision-capable model, install a model that fits the host and supports your task. For document upload and semantic search, install the embedding model once:

```powershell
ollama pull nomic-embed-text
```

If Ollama runs at another address, set `OLLAMA_BASE_URL` in `.env.local` and restart the app:

```dotenv
OLLAMA_BASE_URL=http://192.168.1.20:11434
```

## Connect a phone or tablet

Connect the phone and host to the same trusted Wi-Fi, or connect the phone to the host's hotspot. On the host, click **Phone** in the app and scan the QR code, or open `http://HOST-IP:3000` on the phone. Replace `HOST-IP` with the host's current Wi-Fi/hotspot IPv4 address. The Phone dialog lets you edit the URL and QR code; for Docker, use the host's IP if the detected address belongs to the container.

`localhost` and `127.0.0.1` on a phone refer to the phone itself. If the page does not open, allow inbound TCP port 3000 on the host's private firewall and check that the Wi-Fi network does not isolate devices. Do not create a router port-forward. The app has no login and local HTTP is not encrypted. See [phone and tablet access](docs/mobile-access.md) for more detail.

## Chats and storage

Chats, memories, and skills are saved in `data/`; uploaded images are saved under `data/uploads/`. Keep and back up this folder to preserve history and attachments. Chats do not expire automatically, but the host needs disk space. Long conversations are still limited by the model's context window and the host's RAM/VRAM; old messages can remain saved even when they no longer fit in the model's active context.

The selected model and active chat are browser-local preferences. A phone can therefore have a different selected model or active chat from the host browser, while both use the same host-side saved data.

## Features

- Stream chats with installed Ollama models; regenerate and switch between saved answer variants.
- Choose context sizes from 4K through 256K, within model and hardware limits.
- Attach PNG/JPEG images up to 12 MB for vision-capable models.
- Upload text and selectable-text PDFs for local embedding and document search.
- Save memories and reusable skills on the host.
- Copy replies and code, export conversations as Markdown/JSON/text, and connect phones with a local QR code.
- Use coding, science, daily-life, and general starter modes.

## Docker

Docker is optional. With Ollama running on the host, build and start the UI with:

```powershell
docker compose up -d --build
```

Open <http://localhost:3000>. For phone access, copy `.env.example` to `.env`, set `UI_BIND_ADDRESS=0.0.0.0`, and run `docker compose up -d`. App files persist in `./data`.

To run Ollama in a container too, use the [Docker operations guide](docs/docker.md). The first Docker image and model downloads need internet or preloaded local caches; after they are present, the stack can run offline.

## More documentation

- [Setup guide with screenshots](SETUP.md)
- [Ollama and context limits](docs/ollama-and-context.md)
- [Phone and tablet access](docs/mobile-access.md)
- [Docker operations](docs/docker.md)
- [Architecture and local data](docs/architecture.md)
- [Contributing](CONTRIBUTING.md)
