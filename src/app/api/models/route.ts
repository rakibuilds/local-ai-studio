import { NextResponse } from 'next/server';

export async function GET() {
  const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/tags`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      return NextResponse.json({ models: [], error: `Ollama returned ${res.status}.` }, { status: 502 });
    }
    const data = await res.json();
    return NextResponse.json({ models: data.models || [], ollamaUrl });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Connection failed';
    return NextResponse.json({ models: [], ollamaUrl, error: `Cannot reach Ollama at ${ollamaUrl}: ${detail}` }, { status: 503 });
  } finally {
    clearTimeout(timeout);
  }
}