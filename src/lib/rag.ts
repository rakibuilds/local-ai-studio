export type DocChunk = {
  id: string;
  source: string;
  text: string;
  embedding: number[];
};

export function chunkText(text: string, source: string, chunkSize = 1200, overlap = 150): Omit<DocChunk, 'embedding'>[] {
  const chunks: Omit<DocChunk, 'embedding'>[] = [];
  let start = 0;
  let index = 0;

  while (start < text.length) {
    const slice = text.slice(start, start + chunkSize).trim();
    if (slice) {
      chunks.push({ id: `${source}-${index++}`, source, text: slice });
    }
    start += chunkSize - overlap;
  }
  return chunks;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
