# Docker operations

## Offline preparation

Docker is optional. The first build may need internet to obtain the Node base image and npm packages; the first Ollama model pull may need internet too. Prepare the image and models while connected, or transfer/import cached Docker images and preloaded Ollama model data. After preparation, the containers and local network chat do not need internet.

## UI container with host Ollama

Install/start Ollama on the host computer and make sure the required model is installed. From the project root:

```powershell
docker compose up -d --build
docker compose logs -f local-ai-studio
```

Open <http://localhost:3000>. Compose uses `http://host.docker.internal:11434` so the container can call host Ollama. App data is mounted from `./data` to `/app/data`.

To enable phone access, copy `.env.example` to `.env`, set `UI_BIND_ADDRESS=0.0.0.0`, and run `docker compose up -d`. Open `http://HOST-IP:3000` on a device connected to the host's trusted Wi-Fi/hotspot. Port 3000 must be allowed on the host's private firewall. The app has no login; do not expose it publicly. See [mobile access](mobile-access.md).

Stop the UI container:

```powershell
docker compose down
```

## UI and Ollama containers

The bundled Compose profile runs Ollama in a container and connects the UI to it by service name:

```powershell
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled up -d --build
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled exec ollama ollama pull qwen2.5:0.5b
```

The model pull is a one-time download for that Ollama data volume. The volume is named `ollama_data`; it survives `down`. Removing the volume deletes the model files. The bundled service does not configure GPU passthrough, so host-installed Ollama is usually simpler for GPU use.

Stop the bundled stack:

```powershell
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled down
```

## Persistent app data

The host `./data` directory stores `chats.json`, `memories.json`, `skills.json`, and uploaded images under `uploads/`. Keep and back up this directory to keep chat history. The separate `ollama_data` volume stores bundled model files. Neither should be removed during normal upgrades.

## Build details

The Dockerfile builds Next.js standalone output and runs it as the unprivileged `node` user. Compose publishes host port 3000 and mounts `./data`. `UI_BIND_ADDRESS` controls which host interface receives the published port: the default `127.0.0.1` is host-only; `0.0.0.0` allows LAN interfaces, subject to firewall rules.
