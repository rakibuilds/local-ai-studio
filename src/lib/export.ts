export function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export function exportConversation(format: 'md' | 'json' | 'txt', data: {
  title: string;
  model: string;
  contextWindow: number;
  memories: string[];
  activeSkills: string[];
  messages: { role: 'user' | 'assistant'; content: string }[];
}) {
  const baseName = data.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'chat_export';
  if (format === 'json') {
    downloadBlob(JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2), `${baseName}.json`, 'application/json');
  } else if (format === 'txt') {
    const text = data.messages.map((message) => `[${message.role === 'user' ? 'YOU' : data.model.toUpperCase()}]\n${message.content}`).join('\n\n========================================\n\n');
    downloadBlob(text, `${baseName}.txt`, 'text/plain;charset=utf-8');
  } else {
    const markdown = `# ${data.title}\n\n- **Model:** ${data.model}\n- **Context:** ${data.contextWindow}\n\n---\n\n` + data.messages.map((message) => `### ${message.role === 'user' ? 'You' : data.model}\n\n${message.content}`).join('\n\n---\n\n');
    downloadBlob(markdown, `${baseName}.md`, 'text/markdown;charset=utf-8');
  }
}
