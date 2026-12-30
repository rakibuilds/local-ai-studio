# Ollama, models, and context

## Local Ollama setup

The Next.js server calls Ollama. By default it uses:

```text
http://127.0.0.1:11434
```

Install Ollama and download at least one chat model while internet is available, or transfer a model that is already installed. Examples:

```powershell
ollama pull qwen2.5:0.5b
ollama pull qwen2.5-coder:7b
ollama list
```

The smaller model is a low-resource starting point, not a guarantee of speed or quality on every computer. Choose a model that fits your RAM/VRAM and has the capabilities you need. Once the model is installed and Ollama is running, inference does not need internet.

To make the UI use another Ollama address, create `.env.local` in the project root for a direct Node.js run, or set `OLLAMA_BASE_URL` in `.env` for Compose. Use an address reachable from the Next.js server/container, then restart it. The configured Ollama host receives prompts, attached images, and document text sent for embeddings.

## Context window

The UI offers 4K, 8K, 16K, 32K, 64K, 128K, and 256K. It sends the selected value to Ollama as `options.num_ctx`. The model and Ollama version must support the requested size, and the host must have enough memory. Larger context can use substantially more RAM/VRAM and slow down or fail. Start small and increase the value only when the host can handle it.

The UI keeps chat history on disk, but that does not mean the model can process an unlimited transcript in one request. Ollama/model context limits still apply; old messages can fall outside the model's effective context. Disk space also limits how much history and how many images can be retained.

## Image understanding

The composer accepts one PNG or JPEG image up to 12 MB. The image is saved in `data/uploads/` and sent to Ollama when the chat runs. Choose a vision-capable model; a text-only model cannot interpret the pixels. Both image storage and inference can remain on the host when using local Ollama.

## Document search

Text and selectable-text PDF uploads are embedded by the configured Ollama server using `nomic-embed-text` by default. Install it once on that server:

```powershell
ollama pull nomic-embed-text
```

Document upload and search then work without internet. Scanned image PDFs have no selectable text and need OCR before upload. The document text and embedding requests go to the configured Ollama server; use same-host Ollama to keep them on the host.

## Not included

This app does not generate images or video and does not bundle model weights. Those require separate models and runtimes.
