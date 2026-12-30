import { useEffect, useState } from 'react';

export default function useModels() {
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [ollamaError, setOllamaError] = useState('');

  useEffect(() => {
    fetch('/api/models')
      .then(async (response) => ({ response, data: await response.json() }))
      .then(({ response, data }) => {
        if (data.models?.length) {
          const names: string[] = data.models.map((model: { name: string }) => model.name).filter((name: string) => !name.includes('embed') && !name.includes(':cloud'));
          if (names.length) {
            setModels(names);
            setOllamaError('');
            setSelectedModel(names.includes('qwen2.5-coder:7b') ? 'qwen2.5-coder:7b' : names[0]);
          } else {
            setOllamaError('Ollama is connected, but no chat models were found. Run `ollama pull qwen2.5-coder:7b` or install another model.');
          }
        } else {
          setOllamaError(data.error || (!response.ok ? 'Could not load Ollama models.' : 'No local chat models found.'));
        }
      })
      .catch((error: unknown) => setOllamaError(`Could not load Ollama models: ${error instanceof Error ? error.message : 'network error'}`));
  }, []);

  return { models, selectedModel, setSelectedModel, ollamaError };
}
