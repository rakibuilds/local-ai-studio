import { NextResponse } from 'next/server';

export async function GET() {
  const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  try {
    const res = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/tags`, { cache: 'no-store' });
    if (!res.ok) {
      return NextResponse.json({ models: [], error: `Ollama returned ${res.status}.` }, { status: 502 });
    }
    const data = await res.json();
    return NextResponse.json({ models: data.models || [], ollamaUrl });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Connection failed';
    return NextResponse.json({ models: [], ollamaUrl, error: `Cannot reach Ollama at ${ollamaUrl}: ${detail}` }, { status: 503 });
  }
}
