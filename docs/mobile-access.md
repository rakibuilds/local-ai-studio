# Phone and tablet access without internet

Run the UI and Ollama on a computer you own. Connect a phone/tablet to the same Wi-Fi or to the computer's hotspot. The phone needs a browser only; the model, chat history, and uploads stay on the host. A local network connection is enough and does not need internet or mobile data.

Before disconnecting the host from the internet, install the app dependencies and Ollama models it needs. Keep the host awake and both the UI and Ollama running while chatting. Chats have no automatic expiry, but they use the host's disk space; context size and response speed depend on the host's memory and model.

## Start the host UI

### Node.js

In the project folder, run:

```powershell
npm run dev:lan
```

For a built production server:

```powershell
npm run build
npm run start:lan
```

The `dev` and `start` scripts in this project also bind to all host interfaces. `dev:lan` and `start:lan` make that intent explicit. Keep the host firewall limited to your private network.

### Docker Compose

Create `.env` from the example and set the UI's host binding:

```powershell
Copy-Item .env.example .env
notepad .env
```

```bash
cp .env.example .env
nano .env
```

Set:

```dotenv
UI_BIND_ADDRESS=0.0.0.0
```

Then start or update the container:

```powershell
docker compose up -d --build
```

`UI_BIND_ADDRESS` affects the host-side published port. The container listens on port 3000. Ollama must be reachable at `OLLAMA_BASE_URL` from the container.

## Open the host address on the phone

On the host, open **Phone** in Local AI Studio. Scan the QR code or copy one of the detected interface addresses. You can also find the address manually:

- Windows: run `ipconfig` and use the IPv4 address of the active Wi-Fi or hotspot adapter.
- macOS: try `ipconfig getifaddr en0`; otherwise check the active adapter in System Settings → Network.
- Linux: run `ip -4 addr` and use the active Wi-Fi/hotspot interface address.

On the phone, open Chrome, Safari, or another browser and go to:

```text
http://HOST-COMPUTER-IP:3000
```

For example: `http://192.168.1.24:3000`. Do not use `localhost` or `127.0.0.1` on the phone; they point to the phone, not the host.

## Troubleshooting

1. Open `http://localhost:3000` on the host and confirm the UI is running.
2. Confirm the phone and host are connected to the same Wi-Fi/hotspot. Guest Wi-Fi may isolate devices.
3. Confirm the host IP is current and comes from the active Wi-Fi/hotspot adapter, not a Docker bridge or VPN adapter.
4. Allow inbound TCP port 3000 on the host's private/local firewall profile. Do not add a router port-forward.

Example Windows PowerShell firewall rule (run as Administrator; this limits access to the local subnet):

```powershell
New-NetFirewallRule -DisplayName "Local AI Studio local network" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -Profile Private -RemoteAddress LocalSubnet
```

On macOS, allow incoming Node.js connections in the firewall prompt or System Settings → Network → Firewall. On Linux with UFW, replace the sample subnet with your actual local subnet:

```bash
sudo ufw allow from 192.168.1.0/24 to any port 3000 proto tcp
```

## Privacy and limits

The phone sends requests to the host UI. The host UI sends prompts and attachments to the Ollama server configured by `OLLAMA_BASE_URL`. With the default same-host Ollama, they stay on the host computer. With a remote Ollama URL, that other server receives them.

The UI has no login, and local HTTP is not encrypted. Use a trusted private network or hotspot. Anyone with network access to the host port may reach the UI while it is running. Do not expose it to the public internet.
