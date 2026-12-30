# Phone and tablet access over Wi-Fi or a hotspot

Use the computer running Local AI Studio as the host. Android and iPhone/iPad devices need only a browser. The host computer runs the Next.js UI and Ollama; the phone sends chat requests to the UI over the local network. The phone does not need its own model download, Node.js, Docker, or Ollama installation.

The host must remain awake with the UI and Ollama running. Local use does not need internet once software and models are installed, but the host and phone must share a network that allows device-to-device traffic.

## 1. Connect both devices

Choose one:

- Connect the host computer and phone/tablet to the same trusted Wi-Fi network.
- Turn on the host computer's personal/mobile hotspot and connect the phone/tablet to it.

Some guest Wi-Fi networks enable client isolation, which blocks devices from reaching each other. Use a trusted home network or host hotspot if that happens. Do not expose the app with router port forwarding.

## 2. Start the UI with LAN binding

### Direct Next.js setup

From the project folder, start the development server with the LAN script:

```powershell
npm run dev:lan
```

```bash
npm run dev:lan
```

For a production server instead:

```powershell
npm run build
npm run start:lan
```

```bash
npm run build
npm run start:lan
```

`dev:lan` and `start:lan` listen on all host interfaces. The normal `npm run dev` and `npm run start` scripts bind to localhost only.

### Docker Compose setup

In the project directory, create and edit `.env`:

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

Then apply the port binding:

```powershell
docker compose up -d
```

```bash
docker compose up -d
```

Use `docker compose up -d --build` if the image has not been built yet or the app source changed. Ollama remains reachable from the app container through the `OLLAMA_BASE_URL` setting.

## 3. Find the host computer's Wi-Fi or hotspot address

Use the IPv4 address on the active Wi-Fi or hotspot interface. Do not use `127.0.0.1`; that always means the current device.

### Windows

In PowerShell or Command Prompt, run:

```powershell
ipconfig
```

Find `IPv4 Address` under the connected Wi-Fi adapter. When the PC hosts a hotspot, check the active hotspot or Wi-Fi Direct adapter shown by `ipconfig` and use its IPv4 address.

### macOS

For the usual Wi-Fi interface, run:

```bash
ipconfig getifaddr en0
```

If that prints nothing, find the connected interface in System Settings → Network or run `ifconfig` and inspect the active Wi-Fi/hotspot interface.

### Linux

Run:

```bash
ip -4 addr
```

Use the `inet` address shown on the active Wi-Fi/hotspot interface (often named `wlan0` or `wlp...`). Avoid loopback and Docker bridge addresses.

## 4. Open the UI on the phone or tablet

On Android, open Chrome or another browser. On iPhone/iPad, open Safari or another browser. Enter the host computer's address and port:

```text
http://HOST-COMPUTER-IP:3000
```

For example, if the host IP is `192.168.1.24`, open `http://192.168.1.24:3000`.

## 5. If the phone cannot connect

1. Confirm the host UI is still running and can open at `http://localhost:3000` on the host.
2. Confirm the phone and host are on the same Wi-Fi/hotspot, and that client isolation is off.
3. Confirm you used the host's current Wi-Fi/hotspot IPv4 address, not `localhost` or `127.0.0.1`.
4. Allow inbound TCP port 3000 on the host's private/local firewall profile.

Windows PowerShell, run as Administrator, with a private profile rule scoped to the local subnet:

```powershell
New-NetFirewallRule -DisplayName "Local AI Studio local network" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -Profile Private -RemoteAddress LocalSubnet
```

On macOS, allow incoming connections for Node.js in the firewall prompt or System Settings → Network → Firewall. On Linux with UFW, replace the example subnet with your actual local subnet:

```bash
sudo ufw allow from 192.168.1.0/24 to any port 3000 proto tcp
```

Do not open this port to the public internet or add a router port-forward.

## Privacy and limits

The phone browser talks to the host computer, and the host app sends requests to its configured Ollama server. With Ollama on the same host, prompts and images stay on that computer. With a remote `OLLAMA_BASE_URL`, the remote Ollama machine also receives those requests.

The app has no login and local HTTP is not encrypted. Use a trusted private network or hotspot. Other devices on the same network may be able to reach the app while it is running. Model speed and context size are still limited by the host computer; the phone does not add inference memory or processing power.
