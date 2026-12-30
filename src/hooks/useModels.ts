import { useCallback, useEffect, useState } from 'react';

const KEY = 'selectedModel';

export default function useModels() {
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setModel] = useState<string>(() => {
    try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; }
  });
  const [ollamaError, setOllamaError] = useState('');

  const setSelectedModel = useCallback((name: string) => {
    setModel(name);
    try { localStorage.setItem(KEY, name); } catch {}
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/models', { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        const names: string[] = (data.models ?? [])
          .map((m: { name: string }) => m.name)
          .filter((n: string) => !n.includes('embed') && !n.includes(':cloud'));
        if (!names.length) {
          setOllamaError(data.error || 'No local chat models found. Install one with `ollama pull`.');
          return;
        }
        setModels(names);
        setModel((current) => (names.includes(current) ? current : names[0]));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setOllamaError('Could not load Ollama models. Is Ollama running?');
      });

    return () => controller.abort();
  }, []);

  return { models, selectedModel, setSelectedModel, ollamaError };
}