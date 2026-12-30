import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { DocChunk } from '@/lib/rag';
import type { ChatSession, CustomSkill, ImageAttachment, Message } from '@/lib/types';
import { modelSupportsVision } from '@/lib/modelCapabilities';

type Options = {
  chats: ChatSession[];
  setChats: Dispatch<SetStateAction<ChatSession[]>>;
  activeId: string;
  setActiveId: (id: string) => void;
  memories: string[];
  skills: CustomSkill[];
  model: string;
  numCtx: number;
  docName: string;
  docRawText: string;
  docChunks: DocChunk[];
  persistToDisk: () => void;
};

export default function useChatStream(o: Options) {
  const [loading, setLoading] = useState(false);
  const [streamingChatId, setStreamingChatId] = useState<string | null>(null);
  const [pendingSave, setPendingSave] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const { persistToDisk } = o;

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (pendingSave) persistToDisk();
  }, [pendingSave, persistToDisk]);

  // Stream a reply into the last assistant message of chat `id`.
  // `variantIndex` picks which variant slot to write into (0 = content, 1+ = alternatives).
  const runStream = async (
    id: string,
    historyWithPlaceholder: Message[],
    userText: string,
    variantIndex: number,
  ) => {
    if (abortRef.current) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setStreamingChatId(id);

    const append = (token: string) =>
      o.setChats((prev) => prev.map((c) => {
        if (c.id !== id) return c;
        const msgs = [...c.messages];
        const last = msgs[msgs.length - 1];
        if (!last) return c;
        const variants = last.variants ? [...last.variants] : [last.content];
        variants[variantIndex] = (variants[variantIndex] ?? '') + token;
        msgs[msgs.length - 1] = {
          ...last,
          content: variants[variantIndex],
          variants,
          selectedVariant: variantIndex,
        };
        return { ...c, messages: msgs };
      }));

    const readLine = (line: string) => {
      try {
        const json = JSON.parse(line);
        if (json.message?.content) append(json.message.content);
        if (json.error) append(json.error);
      } catch {}
    };

    try {
      let docContext = '';
      if (o.docName && o.docRawText.length <= 15000) {
        docContext = `File (${o.docName}):\n${o.docRawText}`;
      } else if (o.docName && o.docChunks.length) {
        const res = await fetch('/api/rag', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: userText, chunks: o.docChunks }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          docContext = (data.matches ?? [])
            .map((m: DocChunk) => `[${m.source ?? o.docName}]: ${m.text ?? ''}`)
            .join('\n\n---\n\n');
        }
      }

      const active = o.skills.filter((s) => s.active);
      const prompt = ['You are a helpful, accurate local AI assistant.'];
      if (o.memories.length) {
        prompt.push(`Permanent User Memories:\n${o.memories.map((m) => `- ${m}`).join('\n')}`);
      }
      if (active.length) {
        prompt.push(`Active Skills:\n${active.map((s) => `[Skill: ${s.name}]\n${s.instruction}`).join('\n\n')}`);
      }

      const vision = await modelSupportsVision(o.model);
      const messagesForOllama = historyWithPlaceholder.map(({ image: img, ...m }) => {
        // Strip variant metadata before sending to Ollama
        const { variants: _v, selectedVariant: _s, ...plain } = m;
        if (!img) return plain;
        if (!vision) {
          const note = plain.content?.trim()
            ? `${plain.content}\n\n[Image "${img.name}" attached but not sent — current model cannot view images.]`
            : `[Image "${img.name}" attached but not sent — current model cannot view images.]`;
          return { ...plain, content: note };
        }
        if (img.path) return { ...plain, images: [img.path] };
        if (img.dataUrl) return { ...plain, images: [img.dataUrl.split(',')[1]] };
        return plain;
      });

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: messagesForOllama,
          model: o.model,
          systemPrompt: prompt.join('\n\n'),
          docContext,
          numCtx: o.numCtx,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        append(data.error || `Ollama request failed (${res.status}).`);
      } else if (res.body?.getReader) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          lines.forEach(readLine);
        }
        readLine(buffer);
      } else {
        (await res.text()).split('\n').forEach(readLine);
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') append(`\n[Connection Error: ${(e as Error).message}]`);
    } finally {
      abortRef.current = null;
      setLoading(false);
      setStreamingChatId(null);
      setPendingSave((n) => n + 1);
    }
  };

  const send = async (text: string, image: ImageAttachment | null) => {
    if (abortRef.current) return;

    const userText = text || 'Please analyze the attached image.';
    const existing = o.chats.find((c) => c.id === o.activeId);
    const id = existing?.id ?? Date.now().toString();
    const history: Message[] = [
      ...(existing?.messages ?? []),
      { role: 'user', content: userText, ...(image ? { image } : {}) },
    ];
    const chat: ChatSession = {
      id,
      title: existing?.messages.length ? existing.title : userText.slice(0, 32),
      messages: [
        ...history,
        { role: 'assistant', content: '', variants: [''], selectedVariant: 0 },
      ],
      updatedAt: Date.now(),
    };
    o.setChats((prev) => (existing ? prev.map((c) => (c.id === id ? chat : c)) : [chat, ...prev]));
    o.setActiveId(id);

    await runStream(id, chat.messages, userText, 0);
  };

  // Add a NEW variant to the last assistant message and stream into it.
  // All previous variants are kept — nothing is overwritten.
  const regenerate = async () => {
    if (abortRef.current) return;
    const existing = o.chats.find((c) => c.id === o.activeId);
    if (!existing || existing.messages.length < 2) return;

    // Find the preceding user message
    let userIdx = -1;
    for (let i = existing.messages.length - 1; i >= 0; i--) {
      if (existing.messages[i].role === 'user') { userIdx = i; break; }
    }
    if (userIdx === -1) return;

    const userMsg = existing.messages[userIdx];
    const userText = userMsg.content || 'Please analyze the attached image.';

    const lastAssistant = existing.messages[existing.messages.length - 1];
    const currentVariants = lastAssistant.variants ?? [lastAssistant.content];
    const newVariantIndex = currentVariants.length;
    const newVariants = [...currentVariants, ''];

    const updatedMessages: Message[] = [
      ...existing.messages.slice(0, -1),
      {
        ...lastAssistant,
        content: '',
        variants: newVariants,
        selectedVariant: newVariantIndex,
      },
    ];

    o.setChats((prev) =>
      prev.map((c) => (c.id === existing.id ? { ...c, messages: updatedMessages, updatedAt: Date.now() } : c))
    );

    await runStream(existing.id, updatedMessages, userText, newVariantIndex);
  };

  // Switch which variant is shown for a given message and persist.
  const selectVariant = (messageIndex: number, variantIndex: number) => {
    const existing = o.chats.find((c) => c.id === o.activeId);
    if (!existing) return;
    o.setChats((prev) => prev.map((c) => {
      if (c.id !== existing.id) return c;
      const msgs = [...c.messages];
      const msg = msgs[messageIndex];
      if (!msg || !msg.variants) return c;
      msgs[messageIndex] = {
        ...msg,
        content: msg.variants[variantIndex] ?? msg.content,
        selectedVariant: variantIndex,
      };
      return { ...c, messages: msgs };
    }));
    setPendingSave((n) => n + 1);
  };

  const stop = () => {
    abortRef.current?.abort();
    setStreamingChatId(null);
  };

  return { loading, streamingChatId, send, regenerate, selectVariant, stop };
}