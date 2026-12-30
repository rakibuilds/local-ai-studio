# Local AI Studio setup

Clone this repository to create its project folder, then use this guide to install the app, start local Ollama, and send your first private chat. This Markdown guide and its screenshots are readable before installation. After dependencies are installed and the app is running, open <http://localhost:3000/setup> on the host for the interactive visual guide.

## 1. Clone the repository

If you do not already have the project, clone it to create the `local-ai-studio` folder:

```powershell
git clone https://github.com/rakibuilds/local-ai-studio.git
cd local-ai-studio
```

If you already have the project, open a terminal in its folder instead. You can also download the repository ZIP and extract it if Git is not installed.

## 2. Prepare the host once

Install [Node.js 20.9 or newer](https://nodejs.org/) and [Ollama](https://ollama.com/download). Start Ollama using its desktop app or system service. If it is not already running, start it in a separate terminal:

```powershell
ollama serve
```

Install project dependencies while online, or use the dependency cache prepared for an offline computer:

```powershell
npm ci
```

The project dependencies must be installed before the local setup page can run. Model downloads happen in the visual guide in the next step. Once dependencies and model files are available locally, the app and Ollama can run without internet.

## 3. Run the app and send your first chat

From the project folder:

```powershell
npm run dev
```

Open <http://localhost:3000/setup> on the host. Choose a model in the visual guide, run its `ollama pull` command in another terminal, and leave the app server running. If you want document search, also run `ollama pull nomic-embed-text` in that terminal. Then choose **Open chat after the model is ready**, select the installed model, type a message, and press **Send**. The default Ollama address (`127.0.0.1:11434`) keeps inference on the same computer.

The dev and start scripts bind to all host interfaces so another device can connect. Use a trusted local network and do not expose this app publicly; it has no login and local HTTP is not encrypted.

![Local AI Studio chat screen](docs/assets/chat-interface.png)

## 4. Open it on a phone or tablet

1. Connect the host and phone to the same trusted Wi-Fi, or connect the phone to the host's hotspot.
2. On the host, open **Phone** in the app.
3. Scan the QR code with the phone camera, or enter the displayed host URL in the phone's browser.
4. If needed, edit the URL to use the host computer's active Wi-Fi/hotspot IPv4 address, followed by `:3000`.

If you need to find the host address manually, use the active Wi-Fi or hotspot adapter's IPv4 address:

```powershell
ipconfig
```

```bash
ip -4 addr
```

On macOS, `ipconfig getifaddr en0` usually prints the Wi-Fi address. Avoid loopback (`127.0.0.1`) and Docker/VPN adapter addresses.

The screenshot below is an example only. Its address and QR code are specific to the computer where the screenshot was taken; use the live link shown by your running app.

![Phone connection dialog example](docs/assets/phone-link-qr.png)

Do not use `localhost` or `127.0.0.1` on the phone; those addresses point to the phone. If the page does not open, check that the host is awake, both devices are on the same network, and the host firewall allows inbound TCP port 3000 on its private network profile. Some guest Wi-Fi networks block device-to-device traffic. Do not add a router port-forward.

On Windows, if the firewall blocks the connection, run this once in PowerShell as Administrator. It allows port 3000 only from the local subnet on a Private network profile:

```powershell
New-NetFirewallRule -DisplayName "Local AI Studio local network" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -Profile Private -RemoteAddress LocalSubnet
```

For Docker, the QR dialog may show an address inside the container. Edit it to use the host computer's Wi-Fi/hotspot IPv4 address.

## 5. Docker setup (optional)

With Ollama running on the host, build and start the UI:

```powershell
docker compose up -d --build
```

Open [http://localhost:3000](http://localhost:3000). The app data is stored in the project `data/` folder. To connect from a phone, copy `.env.example` to `.env`, set `UI_BIND_ADDRESS=0.0.0.0`, then run `docker compose up -d` and use the host computer's IP on the phone.

The initial Docker image and model downloads need internet or preloaded caches. Once those are present, Docker can run offline. For the bundled Ollama option and stop commands, see [Docker operations](docs/docker.md).

## 6. Saved chats and limits

Chats, memories, and skills are saved under `data/`; uploaded images are in `data/uploads/`. Keep and back up this folder to retain history. There is no automatic chat expiry, but storage is limited by the host's free disk space. The model's context window and the host's RAM/VRAM limit how much of a long conversation it can use to generate a reply.

The selected model and active chat are browser-local preferences. Chat content is saved by the host app and is available to phone and desktop browsers connected to that host.

## Troubleshooting

- **No model appears:** Make sure Ollama is running and a model is installed; check with `ollama list`.
- **Ollama connection error:** The default address is `http://127.0.0.1:11434`. Set `OLLAMA_BASE_URL` only if Ollama runs at another reachable address.
- **Phone cannot connect:** Confirm the host IP, same Wi-Fi/hotspot, firewall access to port 3000, and no client isolation.
- **Document search fails:** Install `nomic-embed-text` on the Ollama server configured for the app.
- **Image analysis fails:** Choose a vision-capable Ollama model. Text-only models cannot interpret image content.
- **Voice behaves differently across devices:** Voice uses browser and operating-system speech features; availability and network behavior depend on that deviceSee the [README](README.md) for the project overview and the [documentation index](docs/README.md) for detailed guides.
