import { NextRequest } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads');

async function resolveImageEntry(entry: string): Promise<string> {
  // New-style: "/api/uploads/<filename>" → read from disk, base64
  if (entry.startsWith('/api/uploads/')) {
    const filename = path.basename(entry);
    if (!filename || filename.includes('..')) return '';
    try {
      const buffer = await readFile(path.join(UPLOAD_DIR, filename));
      return buffer.toString('base64');
    } catch {
      return ''; // missing file — skip silently
    }
  }
  // Legacy: already base64 from a dataUrl
  return entry;
}

export async function POST(req: NextRequest) {
  try {
    const {
      messages,
      model = 'qwen2.5-coder:7b',
      systemPrompt,
      docContext,
      numCtx = 16384,
    } = await req.json();

    if (!Array.isArray(messages)) {
      return Response.json({ error: 'A messages array is required.' }, { status: 400 });
    }

    // Resolve any image entries to base64 before sending to Ollama
    const resolvedMessages = await Promise.all(
      messages.map(async (m: any) => {
        if (!Array.isArray(m.images) || m.images.length === 0) return m;
        const images = (
          await Promise.all(m.images.map((entry: string) => resolveImageEntry(entry)))
        ).filter(Boolean);
        return { ...m, images };
      })
    );

    const finalMessages = [...resolvedMessages];
    const systemParts = [
      systemPrompt,
      docContext ? `Use this local file/document context to answer accurately:\n\n${docContext}` : '',
    ].filter(Boolean);

    if (systemParts.length > 0) {
      finalMessages.unshift({ role: 'system', content: systemParts.join('\n\n') });
    }

    const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
    const ollamaRes = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: finalMessages,
        stream: true,
        options: { num_ctx: Number(numCtx) },
      }),
    });

    if (!ollamaRes.ok) {
      const detail = await ollamaRes.text();
      return Response.json({ error: detail || `Ollama returned ${ollamaRes.status}.` }, { status: 502 });
    }

    return new Response(ollamaRes.body, {
      headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache' },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Connection failed';
    const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
    return Response.json({ error: `Cannot reach Ollama at ${ollamaUrl}: ${detail}` }, { status: 503 });
  }
}