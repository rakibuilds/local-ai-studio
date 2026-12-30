const cache = new Map<string, string[]>();

export async function getModelCapabilities(model: string): Promise<string[]> {
  if (cache.has(model)) return cache.get(model)!;
  try {
    const res = await fetch('/api/show', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const caps: string[] = Array.isArray(data.capabilities) ? data.capabilities : [];
    cache.set(model, caps);
    return caps;
  } catch {
    return [];
  }
}

export async function modelSupportsVision(model: string): Promise<boolean> {
  const caps = await getModelCapabilities(model);
  return caps.includes('vision');
}