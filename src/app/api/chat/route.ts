import { NextRequest } from 'next/server';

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

    const finalMessages = [...messages];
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
