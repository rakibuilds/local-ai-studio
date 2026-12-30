# Docker operations

## UI container with host Ollama

Start Ollama on the host and make sure a model is installed. From the project root:

```powershell
docker compose up -d --build
docker compose logs -f local-ai-studio
```

The UI listens at `http://localhost:3000`. The Next.js container calls host Ollama at `http://host.docker.internal:11434`. App state is mounted from `./data` to `/app/data`.

To change addresses or expose the UI to LAN devices, create `.env` from `.env.example`. Keep `UI_BIND_ADDRESS=127.0.0.1` for local-only access. Set it to `0.0.0.0` to let Android/iOS devices on the same Wi-Fi or hotspot reach the UI at `http://HOST-IP:3000`. Apply the change with `docker compose up -d`. Use trusted-network firewall rules; the app has no login. See [mobile access](mobile-access.md) for host IP and firewall steps across Windows, macOS, and Linux.

Stop the UI:

```powershell
docker compose down
```

## UI and Ollama containers

The bundled override connects the UI to the Ollama Compose service by service name:

```powershell
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled up -d --build
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled exec ollama ollama pull qwen2.5:0.5b
```

The Ollama container stores models in the `ollama_data` named volume. Use a model that fits the host. The bundled service does not configure GPU passthrough; host-installed Ollama is the simplest route for GPU use.

Stop the bundled stack:

```powershell
docker compose -f docker-compose.yml -f docker-compose.bundled.yml --profile bundled down
```

`down` keeps the named model volume. Removing the volume deletes downloaded models, so do that only when intended.

## Build details

The Dockerfile installs dependencies, builds Next.js standalone output, and runs its generated `server.js` as the unprivileged `node` user. The image creates `/app/data`, then Compose mounts the host `./data` directory there. `.dockerignore` excludes source control metadata, build artifacts, local dependencies, app data, logs, and local environment files from the build context.
