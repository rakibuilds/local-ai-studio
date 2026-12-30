import { NextRequest, NextResponse } from 'next/server';
import { chunkText, cosineSimilarity, DocChunk } from '@/lib/rag';

async function getEmbedding(input: string): Promise<number[]> {
  const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  const res = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/embed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'nomic-embed-text', input }),
  });
  if (!res.ok) {
    throw new Error(
      `Ollama embeddings failed (${res.status}). Install the nomic-embed-text model to use document search.`
    );
  }
  const data = await res.json();
  if (!Array.isArray(data.embeddings?.[0])) {
    throw new Error('Ollama returned no document embedding.');
  }
  return data.embeddings[0];
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get('content-type') || '';

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    let extractedText = '';

    if (file.name.toLowerCase().endsWith('.pdf')) {
      const pdfModule = await import('pdf-parse');
      const pdfParse = (pdfModule as any).default || pdfModule;
      const parsed = await pdfParse(buffer);
      extractedText = parsed.text;
    } else {
      extractedText = buffer.toString('utf-8');
    }

    if (!extractedText.trim()) {
      return NextResponse.json(
        { error: 'No selectable text found (scanned image PDF)' },
        { status: 400 }
      );
    }

    const rawChunks = chunkText(extractedText, file.name);

    // Parallel embeddings with concurrency cap (order preserved by index)
    const CONCURRENCY = 4;
    const embeddedChunks: DocChunk[] = new Array(rawChunks.length);
    let next = 0;

    async function worker() {
      while (next < rawChunks.length) {
        const i = next++;
        const chunk = rawChunks[i];
        const embedding = await getEmbedding(chunk.text);
        embeddedChunks[i] = { ...chunk, embedding };
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, rawChunks.length) }, worker)
    );

    return NextResponse.json({
      source: file.name,
      chunks: embeddedChunks,
      rawText: extractedText,
    });
  }

  const { query, chunks = [] } = await req.json();
  let queryEmbedding: number[];
  try {
    queryEmbedding = await getEmbedding(query);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Document search failed.' },
      { status: 502 }
    );
  }

  const topMatches = (chunks as DocChunk[])
    .map((c) => ({ ...c, score: cosineSimilarity(queryEmbedding, c.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  return NextResponse.json({ matches: topMatches });
}