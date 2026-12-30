import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { model } = await req.json();
    if (!model) return NextResponse.json({ capabilities: [] }, { status: 400 });

    const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
    const res = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/show`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model }),
    });
    if (!res.ok) return NextResponse.json({ capabilities: [] }, { status: 502 });
    const data = await res.json();
    return NextResponse.json({ capabilities: data.capabilities ?? [] });
  } catch {
    return NextResponse.json({ capabilities: [] }, { status: 503 });
  }
}