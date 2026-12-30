# Ollama and hardware guide

## Configure Ollama

The Next.js server connects to the Ollama API. Set `OLLAMA_BASE_URL` to a URL the Next.js process can reach. The default is:

```text
http://127.0.0.1:11434
```

For local development, put the value in `.env.local` and restart Next.js. For Docker Compose, put it in `.env`; the default points to host Ollama at `http://host.docker.internal:11434`.

Check installed models and active memory use:

```powershell
ollama list
ollama ps
```

Pull a model only when you want it installed. Examples:

```powershell
ollama pull qwen2.5:0.5b
ollama pull qwen2.5-coder:7b
ollama pull nomic-embed-text
```

These are examples, not fixed requirements. Model availability and hardware needs change; check the Ollama model library and model card before choosing.

## Context sizes

The UI offers 4K, 8K, 16K, 32K, 64K, 128K, and 256K tokens. It passes the selected value to Ollama's chat API as `options.num_ctx`.

Ollama and the selected model must support the requested context. The selector does not detect hardware capacity. Larger context uses more memory and may slow down or fail if Ollama cannot allocate it. See [Ollama's context length guide](https://docs.ollama.com/context-length) and [FAQ](https://docs.ollama.com/faq).

| Hardware starting point | Try first | Notes |
| --- | --- | --- |
| 4 GB system RAM | Tiny 0.5B–1B quantized model, 4K | Leave memory for the OS and close other apps. |
| 8 GB system RAM | 1B–3B quantized model, 4K–8K | CPU inference may be slow on older processors. |
| 16 GB system RAM | 3B–8B quantized model, 8K–16K | Check free RAM and model size. |
| 32 GB RAM or GPU workstation | Model that fits, 16K–32K | GPU VRAM can be the limiting resource. |
| 64 GB+ workstation | Larger model, 32K–64K | Measure memory while the model is loaded. |
| 128 GB+ workstation/server | Long-context model that fits, 64K–256K | High context can use substantial memory. |

These are rough starting points, not guarantees. Quantization, model architecture, GPU VRAM, system RAM, and other apps affect capacity. A 256K selector option does not mean every model or PC can run 256K. Use `ollama ps` after a request to inspect the allocated context and CPU/GPU split.

## Image understanding

The chat composer accepts one PNG or JPEG image up to 12 MB. It sends the image as base64 to Ollama's chat API. The selected model must support image input. See [Ollama vision](https://docs.ollama.com/capabilities/vision) for model and API details.

Images are saved with the chat in `data/studio.json`; a 12 MB image grows to a larger base64 value. Remove image-heavy chats or back up the data file accordingly. When using a remote Ollama server, the image is sent to that server for inference.

## Image and video generation

This app does not generate images or videos. Generation needs a separate engine and model, with requirements that vary substantially by model, quantization, resolution, frame count, and workflow. A PC that can run a small chat model may not be able to generate images or video locally.

For future integrations, first choose the engine and workflow format. Then make the integration optional, expose a connection/status check, and explain RAM, VRAM, disk, and model download requirements before a user starts a job. Do not imply that a context-window selection predicts media-generation capability.

## Document search

Document upload and semantic search both require the embedding model configured in `src/app/api/rag/route.ts` (`nomic-embed-text` by default). The upload route embeds every document chunk. Install it on the Ollama server selected by `OLLAMA_BASE_URL`:

```powershell
ollama pull nomic-embed-text
```

Text files and PDFs with selectable text are supported. Scanned image PDFs need OCR first.
