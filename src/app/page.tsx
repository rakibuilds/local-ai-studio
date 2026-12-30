'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { DocChunk } from '@/lib/rag';

type ImageAttachment = { name: string; dataUrl: string };
type Message = { role: 'user' | 'assistant'; content: string; image?: ImageAttachment };
type ChatSession = { id: string; title: string; messages: Message[]; updatedAt: number };
type CustomSkill = { id: string; name: string; instruction: string; active: boolean };

const STARTER_PROMPTS = [
  { title: 'Build a Next.js Feature', text: 'Write a typed Next.js App Router API route with clean error handling.' },
  { title: 'Create a Flutter Screen', text: 'Build a responsive Flutter screen with loading state and clean state management.' },
  { title: 'Debug & Refactor Code', text: 'Review my pasted code for bugs, edge cases, and cleaner architecture.' },
  { title: 'Analyze Uploaded File', text: 'Summarize the key details and structure from my attached document.' },
];

const CONTEXT_SIZES = [4096, 8192, 16384, 32768, 65536, 131072, 262144] as const;

const LANG_EXT_MAP: Record<string, string> = {
  typescript: 'ts', ts: 'ts', tsx: 'tsx', javascript: 'js', js: 'js', jsx: 'jsx',
  dart: 'dart', kotlin: 'kt', kt: 'kt', python: 'py', py: 'py', rust: 'rs', rs: 'rs',
  json: 'json', html: 'html', css: 'css', sql: 'sql', bash: 'sh', powershell: 'ps1', markdown: 'md', md: 'md',
};

type IconName = 'menu' | 'plus' | 'messages' | 'close' | 'trash' | 'download' | 'copy' | 'volume' | 'volumeOff' | 'image' | 'file' | 'mic' | 'send' | 'stop' | 'settings' | 'markdown';

function Icon({ name, className = 'h-4 w-4' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    messages: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-3 2v-7.5A7.5 7.5 0 0 1 9.5 6H12" /><path d="M16 3h5v5M21 3l-7 7" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
    volume: <><path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></>,
    volumeOff: <><path d="M11 5 6 9H3v6h3l5 4zM16 9l5 6m0-6-5 6" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8m-8 4h8" /></>,
    mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4zM22 2 11 13" /></>,
    stop: <><rect x="5" y="5" width="14" height="14" rx="2" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4L5.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1L9 7.3h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" /></>,
    markdown: <><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" /><path d="M7 15V9l2 2 2-2v6m3-3 2 2 2-2m-2 2V9" /></>,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths[name]}
    </svg>
  );
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function CodeBlock({ children, className }: { children?: React.ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children || '').replace(/\n$/, '');
  const isInline = !className && !codeText.includes('\n');

  if (isInline) {
    return (
      <code className="bg-zinc-800/90 px-1.5 py-0.5 rounded-md text-emerald-300 text-xs font-mono break-words">
        {children}
      </code>
    );
  }

  const lang = (className?.replace('language-', '') || 'txt').toLowerCase();
  const ext = LANG_EXT_MAP[lang] || 'txt';

  const copyCode = async () => {
    if (await copyText(codeText)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const saveCodeFile = () => {
    downloadBlob(codeText, `generated_${Date.now()}.${ext}`, 'text/plain;charset=utf-8');
  };

  return (
    <div className="relative my-3.5 rounded-xl overflow-hidden border border-zinc-800 bg-[#0a0a0d] shadow-lg">
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-zinc-900/90 border-b border-zinc-800 text-xs text-zinc-400">
        <span className="font-mono uppercase tracking-wider text-[10px] sm:text-[11px] text-zinc-300 shrink-0">
          {lang}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={saveCodeFile}
            className="px-2 sm:px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-200 transition text-[10px] sm:text-[11px] font-medium"
          >
            <span className="inline-flex items-center gap-1"><Icon name="download" className="h-3.5 w-3.5" /> .{ext}</span>
          </button>
          <button
            type="button"
            onClick={copyCode}
            className="px-2 sm:px-2.5 py-1 rounded-md bg-emerald-600/20 hover:bg-emerald-600/30 active:bg-emerald-600/40 border border-emerald-500/30 text-emerald-300 transition text-[10px] sm:text-[11px] font-medium"
          >
            <span className="inline-flex items-center gap-1"><Icon name="copy" className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="p-3 sm:p-4 overflow-x-auto text-[11px] sm:text-xs leading-relaxed text-zinc-100 font-mono">
        <code>{codeText}</code>
      </pre>
    </div>
  );
}

export default function CustomOllamaStudio() {
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [ollamaError, setOllamaError] = useState('');
  const [numCtx, setNumCtx] = useState<(typeof CONTEXT_SIZES)[number]>(8192);

  const [chats, setChats] = useState<ChatSession[]>([]);
  const [memories, setMemories] = useState<string[]>([]);
  const [skills, setSkills] = useState<CustomSkill[]>([]);

  const [newMemory, setNewMemory] = useState('');
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillInstruction, setNewSkillInstruction] = useState('');
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);

  const [activeId, setActiveId] = useState<string>('');
  const [input, setInput] = useState('');
  const [imageAttachment, setImageAttachment] = useState<ImageAttachment | null>(null);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [copiedMsgIdx, setCopiedMsgIdx] = useState<number | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const [docChunks, setDocChunks] = useState<DocChunk[]>([]);
  const [docRawText, setDocRawText] = useState<string>('');
  const [docName, setDocName] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const contextSelectRef = useRef<HTMLSelectElement>(null);

  const chatsRef = useRef<ChatSession[]>([]);
  const memoriesRef = useRef<string[]>([]);
  const skillsRef = useRef<CustomSkill[]>([]);

  useEffect(() => { chatsRef.current = chats; }, [chats]);
  useEffect(() => { memoriesRef.current = memories; }, [memories]);
  useEffect(() => { skillsRef.current = skills; }, [skills]);

  const persistToDisk = useCallback(
    async (
      nextChats?: ChatSession[],
      nextMemories?: string[],
      nextSkills?: CustomSkill[]
    ) => {
      try {
        await fetch('/api/storage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chats: nextChats ?? chatsRef.current,
            memories: nextMemories ?? memoriesRef.current,
            skills: nextSkills ?? skillsRef.current,
          }),
        });
      } catch {}
    },
    []
  );

  useEffect(() => {
    fetch('/api/models')
      .then(async (r) => ({ response: r, data: await r.json() }))
      .then(({ response, data: d }) => {
        if (d.models?.length) {
          const names: string[] = d.models
            .map((m: { name: string }) => m.name)
            .filter((n: string) => !n.includes('embed') && !n.includes(':cloud'));
          if (names.length) {
            setModels(names);
            setOllamaError('');
            if (names.includes('qwen2.5-coder:7b')) setSelectedModel('qwen2.5-coder:7b');
            else setSelectedModel(names[0]);
          } else {
            setOllamaError('Ollama is connected, but no chat models were found. Run `ollama pull qwen2.5-coder:7b` or install another model.');
          }
        } else {
          setOllamaError(d.error || (!response.ok ? 'Could not load Ollama models.' : 'No local chat models found.'));
        }
      })
      .catch((error: unknown) => setOllamaError(`Could not load Ollama models: ${error instanceof Error ? error.message : 'network error'}`));

    fetch('/api/storage')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.chats) && data.chats.length > 0) {
          setChats(data.chats);
          setActiveId(data.chats[0].id);
        }
        if (Array.isArray(data.memories)) setMemories(data.memories);
        if (Array.isArray(data.skills)) setSkills(data.skills);
      })
      .catch(() => {});
  }, []);

  // Smart auto-scroll: only when near bottom
  useEffect(() => {
    const el = streamRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    if (nearBottom || !loading) {
      bottomRef.current?.scrollIntoView({ behavior: loading ? 'auto' : 'smooth' });
    }
  }, [chats, loading]);

  // Close export menu on outside click
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!exportMenuRef.current?.contains(e.target as Node)) setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [exportMenuOpen]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try { window.speechSynthesis?.cancel(); } catch {}
      abortControllerRef.current?.abort();
    };
  }, []);

  // Reset speech when switching chats
  useEffect(() => {
    try { window.speechSynthesis?.cancel(); } catch {}
    setSpeakingIdx(null);
  }, [activeId]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 144)}px`;
  }, [input]);

  const activeChat = chats.find((c) => c.id === activeId);
  const activeSkills = skills.filter((s) => s.active);

  const addMemory = () => {
    const trimmed = newMemory.trim();
    if (!trimmed) return;
    const nextMemories = [...memories, trimmed];
    setMemories(nextMemories);
    setNewMemory('');
    persistToDisk(undefined, nextMemories);
  };

  const removeMemory = (idx: number) => {
    const nextMemories = memories.filter((_, i) => i !== idx);
    setMemories(nextMemories);
    persistToDisk(undefined, nextMemories);
  };

  const addSkill = () => {
    if (!newSkillName.trim() || !newSkillInstruction.trim()) return;
    const created: CustomSkill = {
      id: Date.now().toString(),
      name: newSkillName.trim(),
      instruction: newSkillInstruction.trim(),
      active: true,
    };
    const nextSkills = [created, ...skills];
    setSkills(nextSkills);
    setNewSkillName('');
    setNewSkillInstruction('');
    persistToDisk(undefined, undefined, nextSkills);
  };

  const toggleSkill = (id: string) => {
    const nextSkills = skills.map((s) => (s.id === id ? { ...s, active: !s.active } : s));
    setSkills(nextSkills);
    persistToDisk(undefined, undefined, nextSkills);
  };

  const deleteSkill = (id: string) => {
    const nextSkills = skills.filter((s) => s.id !== id);
    setSkills(nextSkills);
    persistToDisk(undefined, undefined, nextSkills);
  };

  const createNewChat = () => {
    const newChat: ChatSession = {
      id: Date.now().toString(),
      title: 'New Session',
      messages: [],
      updatedAt: Date.now(),
    };
    const nextChats = [newChat, ...chats];
    setChats(nextChats);
    setActiveId(newChat.id);
    setSidebarOpen(false);
    persistToDisk(nextChats);
  };

  const deleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = chats.filter((c) => c.id !== id);
    setChats(filtered);
    if (activeId === id) setActiveId(filtered[0]?.id || '');
    persistToDisk(filtered);
  };

  const copyWholeMessage = async (content: string, idx: number) => {
    if (await copyText(content)) {
      setCopiedMsgIdx(idx);
      setTimeout(() => setCopiedMsgIdx(null), 1800);
    }
  };

  const exportChat = (format: 'md' | 'json' | 'txt') => {
    if (!activeChat || activeChat.messages.length === 0) return;
    const baseName = activeChat.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'chat_export';

    if (format === 'json') {
      const payload = {
        title: activeChat.title,
        model: selectedModel,
        contextWindow: numCtx,
        memories,
        activeSkills: activeSkills.map((s) => s.name),
        exportedAt: new Date().toISOString(),
        messages: activeChat.messages,
      };
      downloadBlob(JSON.stringify(payload, null, 2), `${baseName}.json`, 'application/json');
    } else if (format === 'txt') {
      const txt = activeChat.messages
        .map((m) => `[${m.role === 'user' ? 'YOU' : selectedModel.toUpperCase()}]\n${m.content}`)
        .join('\n\n========================================\n\n');
      downloadBlob(txt, `${baseName}.txt`, 'text/plain;charset=utf-8');
    } else {
      const md =
        `# ${activeChat.title}\n\n- **Model:** ${selectedModel}\n- **Context:** ${numCtx}\n\n---\n\n` +
        activeChat.messages
          .map((m) => `### ${m.role === 'user' ? 'You' : selectedModel}\n\n${m.content}`)
          .join('\n\n---\n\n');
      downloadBlob(md, `${baseName}.md`, 'text/markdown;charset=utf-8');
    }
    setExportMenuOpen(false);
  };

  const startVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Tap the microphone icon on your phone keyboard to dictate directly into the text box!');
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition: any = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.start();
  };

  const speakResponse = (text: string, index: number) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (speakingIdx === index) {
      setSpeakingIdx(null);
      return;
    }
    const cleanText = text
      .replace(/```[\s\S]*?```/g, 'Code block omitted.')
      .replace(/[#*`_]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.onend = () => setSpeakingIdx(null);
    utterance.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(index);
    window.speechSynthesis.speak(utterance);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/rag', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to read file');
      } else {
        setDocName(data.source);
        setDocChunks(data.chunks);
        setDocRawText(data.rawText);
      }
    } catch {
      alert('Error indexing file');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      alert('Choose a PNG or JPEG image.');
      e.target.value = '';
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      alert('Choose an image smaller than 12 MB.');
      e.target.value = '';
      return;
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read image.'));
      reader.onerror = () => reject(new Error('Could not read image.'));
      reader.readAsDataURL(file);
    }).catch((error: unknown) => {
      alert(error instanceof Error ? error.message : 'Could not read image.');
      return '';
    });
    if (dataUrl) setImageAttachment({ name: file.name, dataUrl });
    e.target.value = '';
  };

  const stopGeneration = () => {
    abortControllerRef.current?.abort();
    setLoading(false);
  };

  const sendMessage = async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    if ((!textToSend && !imageAttachment) || loading) return;
    const userText = textToSend || 'Please analyze the attached image.';
    const attachedImage = imageAttachment;

    let currentId = activeId;
    let updatedChats = [...chats];

    if (!currentId) {
      const newChat: ChatSession = {
        id: Date.now().toString(),
        title: userText.slice(0, 32),
        messages: [],
        updatedAt: Date.now(),
      };
      updatedChats = [newChat, ...updatedChats];
      currentId = newChat.id;
      setActiveId(currentId);
    }

    const userMsg: Message = {
      role: 'user',
      content: userText,
      ...(attachedImage ? { image: attachedImage } : {}),
    };

    updatedChats = updatedChats.map((c) =>
      c.id === currentId
        ? {
            ...c,
            title: c.messages.length === 0 ? userText.slice(0, 32) : c.title,
            messages: [...c.messages, userMsg, { role: 'assistant', content: '' }],
            updatedAt: Date.now(),
          }
        : c
    );

    setChats(updatedChats);
    if (!overrideText) setInput('');
    setImageAttachment(null);
    setLoading(true);

    // Build RAG context with guard
    let docContext = '';
    if (docName) {
      if (docRawText.length <= 15000) {
        docContext = `File (${docName}):\n${docRawText}`;
      } else if (docChunks.length > 0) {
        try {
          const ragRes = await fetch('/api/rag', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: textToSend, chunks: docChunks }),
          });
          if (ragRes.ok) {
            const ragData = await ragRes.json();
            if (Array.isArray(ragData.matches)) {
              docContext = ragData.matches
                .map((m: DocChunk) => `[${m.source ?? docName}]: ${m.text ?? ''}`)
                .join('\n\n---\n\n');
            }
          }
        } catch {
          docContext = '';
        }
      }
    }

    const promptBlocks: string[] = ['You are a helpful, accurate local AI assistant.'];

    if (memories.length > 0) {
      promptBlocks.push(
        `Permanent User Memories (always keep in mind):\n${memories.map((m) => `- ${m}`).join('\n')}`
      );
    }

    if (activeSkills.length > 0) {
      promptBlocks.push(
        `Active Skills & Workflows (strictly apply these):\n${activeSkills
          .map((s) => `[Skill: ${s.name}]\n${s.instruction}`)
          .join('\n\n')}`
      );
    }

    const history = updatedChats.find((c) => c.id === currentId)!.messages.slice(0, -1);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const latestRef = { current: updatedChats };

    const appendToken = (token: string) => {
      setChats((prev) => {
        const next = prev.map((c) => {
          if (c.id !== currentId) return c;
          const msgs = [...c.messages];
          const last = msgs[msgs.length - 1];
          if (!last) return c;
          msgs[msgs.length - 1] = { ...last, content: last.content + token };
          return { ...c, messages: msgs };
        });
        latestRef.current = next;
        return next;
      });
    };

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: history.map((message) => {
            const { image, ...plainMessage } = message;
            return image
              ? { ...plainMessage, images: [image.dataUrl.split(',')[1]] }
              : plainMessage;
          }),
          model: selectedModel,
          systemPrompt: promptBlocks.join('\n\n'),
          docContext,
          numCtx,
        }),
      });

      if (!res.ok) {
        let detail = `Ollama request failed (${res.status}).`;
        try {
          const payload = await res.json();
          if (payload.error) detail = payload.error;
        } catch {}
        appendToken(detail);
        return;
      }

      // Universal stream reader with mobile HTTP fallback
      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const json = JSON.parse(line);
              if (json.message?.content) {
                appendToken(json.message.content);
              }
            } catch {}
          }
        }
        if (buffer.trim()) {
          try {
            const json = JSON.parse(buffer);
            if (json.message?.content) appendToken(json.message.content);
          } catch {}
        }
      } else {
        const fullText = await res.text();
        for (const line of fullText.split('\n')) {
          if (!line.trim()) continue;
          try {
            const json = JSON.parse(line);
            if (json.message?.content) appendToken(json.message.content);
          } catch {}
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        appendToken(`\n[Connection Error: ${(err as Error).message}]`);
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
      persistToDisk(latestRef.current, memories, skills);
    }
  };

  return (
      <div className="flex h-[100dvh] min-h-0 bg-[#09090b] text-zinc-100 font-sans overflow-hidden">
      {/* Persistent Memory Modal */}
      {memoryModalOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setMemoryModalOpen(false)}
        >
          <div
            className="bg-zinc-900 border border-zinc-700 rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-4 sm:p-5 shadow-2xl max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-3 gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-white">🧠 Persistent AI Memory</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Saved to <code className="text-emerald-400">data\studio.json</code> — remembered across every chat & device.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMemoryModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1 shrink-0"
                aria-label="Close memory modal"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mb-4">
              <input
                value={newMemory}
                onChange={(e) => setNewMemory(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addMemory()}
                placeholder="e.g., I build Next.js web apps and Flutter Android apps..."
                className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm sm:text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={addMemory}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold text-sm sm:text-xs rounded-xl transition shrink-0"
              >
                + Save
              </button>
            </div>

            <div className="max-h-[45dvh] sm:max-h-60 overflow-y-auto space-y-2">
              {memories.length === 0 ? (
                <div className="text-xs text-zinc-500 text-center py-6 border border-dashed border-zinc-800 rounded-xl px-3">
                  No memories saved yet. Add facts or preferences you want the AI to always remember!
                </div>
              ) : (
                memories.map((mem, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-200"
                  >
                    <span className="break-words min-w-0">• {mem}</span>
                    <button
                      type="button"
                      onClick={() => removeMemory(idx)}
                      className="text-zinc-500 hover:text-red-400 font-bold px-1 shrink-0"
                      aria-label="Remove memory"
                    >
                      <Icon name="close" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Skills Modal */}
      {skillsModalOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSkillsModalOpen(false)}
        >
          <div
            className="bg-zinc-900 border border-zinc-700 rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-4 sm:p-5 shadow-2xl max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-3 gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-white">⚡ Custom Skills</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Create reusable skills and toggle them ON whenever you need them in a conversation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSkillsModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1 shrink-0"
                aria-label="Close skills modal"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="space-y-2 mb-4 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
              <input
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Skill Name (e.g., Flutter Expert, Next.js API Builder)"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm sm:text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
              />
              <textarea
                rows={3}
                value={newSkillInstruction}
                onChange={(e) => setNewSkillInstruction(e.target.value)}
                placeholder="Skill Instructions (e.g., Write clean Flutter/Dart widgets using Riverpod...)"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm sm:text-xs text-zinc-100 focus:outline-none focus:border-amber-500 resize-none"
              />
              <button
                type="button"
                onClick={addSkill}
                disabled={!newSkillName.trim() || !newSkillInstruction.trim()}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 active:bg-amber-700 disabled:opacity-40 text-white font-semibold text-sm sm:text-xs rounded-lg transition"
              >
                + Create & Enable Skill
              </button>
            </div>

            <div className="max-h-[40dvh] sm:max-h-60 overflow-y-auto space-y-2">
              {skills.length === 0 ? (
                <div className="text-xs text-zinc-500 text-center py-5 border border-dashed border-zinc-800 rounded-xl px-3">
                  No custom skills yet. Create your first skill above and toggle it on anytime!
                </div>
              ) : (
                skills.map((skill) => (
                  <div
                    key={skill.id}
                    className={`flex items-start justify-between gap-3 border rounded-xl p-3 text-xs transition ${
                      skill.active
                        ? 'bg-amber-500/10 border-amber-500/40 text-zinc-100'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm flex items-center gap-2 flex-wrap">
                        <span className="break-words">{skill.name}</span>
                        {skill.active && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <p className="text-zinc-400 mt-1 line-clamp-2 break-words">{skill.instruction}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSkill(skill.id)}
                        className={`px-2.5 py-1.5 rounded-lg font-medium transition ${
                          skill.active
                            ? 'bg-amber-600 text-white'
                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                        }`}
                      >
                        {skill.active ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSkill(skill.id)}
                        className="px-2 py-1.5 text-zinc-500 hover:text-red-400 font-bold"
                        aria-label="Delete skill"
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-xs z-30 md:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        id="main-sidebar"
        inert={!sidebarVisible}
        className={`fixed md:static inset-y-0 left-0 z-40 w-[85vw] max-w-72 bg-zinc-950 border-r border-zinc-800/90 flex flex-col p-3.5 transition-all duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${
          sidebarVisible ? 'md:w-72 md:p-3.5' : 'md:w-0 md:p-0 md:border-0 md:overflow-hidden md:pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between mb-3 px-1">
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden flex items-center gap-2.5 min-w-0 flex-1 text-left"
            aria-label="Close navigation"
          >
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-600 flex items-center justify-center font-bold text-black text-xs shadow-md shrink-0">
              AI
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-white truncate">Local AI Studio</div>
              <div className="text-[10px] text-emerald-400 font-medium">Disk Synced • Offline</div>
            </div>
          </button>
          <div className="hidden md:flex items-center gap-2.5 min-w-0 flex-1">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-600 flex items-center justify-center font-bold text-black text-xs shadow-md shrink-0">
              AI
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-white truncate">Local AI Studio</div>
              <div className="text-[10px] text-emerald-400 font-medium">Disk Synced • Offline</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-zinc-400 hover:text-white p-1.5 shrink-0"
            aria-label="Close sidebar"
          >
            <Icon name="close" />
          </button>
        </div>

        <button
          type="button"
          onClick={createNewChat}
          className="w-full min-h-11 py-2.5 px-3.5 bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-700 border border-zinc-800 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition"
        >
          <span className="inline-flex items-center gap-2"><Icon name="plus" /> New conversation</span>
          <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            {numCtx / 1024}K
          </span>
        </button>

        <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-zinc-500 font-semibold mt-4 mb-1.5 px-2">
          <Icon name="messages" className="h-3.5 w-3.5" />
          <span>Saved history ({chats.length})</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {chats.length === 0 ? (
            <div className="text-xs text-zinc-600 px-2 py-4">No saved chats yet. Start typing below!</div>
          ) : (
            chats.map((chat) => (
              <div
                key={chat.id}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer text-sm transition ${
                  chat.id === activeId
                    ? 'bg-zinc-800/90 text-white border border-zinc-700/70'
                    : 'text-zinc-400 hover:bg-zinc-900/70 hover:text-zinc-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(chat.id);
                    setSidebarOpen(false);
                  }}
                  className="min-w-0 flex-1 truncate pr-2 text-left"
                  aria-current={chat.id === activeId ? 'true' : undefined}
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <Icon name="messages" className="h-4 w-4 shrink-0 opacity-70" />
                    <span className="truncate">{chat.title}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={(e) => deleteChat(chat.id, e)}
                  className="opacity-70 md:opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 text-xs px-1 shrink-0"
                  aria-label="Delete chat"
                >
                  <Icon name="trash" className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="pt-3 mt-2 border-t border-zinc-800/80 text-xs text-zinc-500 flex items-center justify-between px-1">
          <span>Saved to D:\ data</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Synced
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top Header Navbar */}
        <header className="border-b border-zinc-800/90 bg-zinc-950/90 backdrop-blur-md px-2 sm:px-4 md:px-5 py-2 flex items-center gap-1.5 md:gap-2 relative z-20 min-w-0">
          <div className="flex items-center gap-1.5 md:gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                if (window.matchMedia('(min-width: 768px)').matches) {
                  setSidebarVisible((visible) => !visible);
                } else {
                  setSidebarVisible(true);
                  setSidebarOpen(true);
                }
              }}
              className="h-9 w-9 md:h-10 md:w-10 grid place-items-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 shrink-0 hover:bg-zinc-800 transition"
              aria-label="Toggle sidebar"
              aria-controls="main-sidebar"
              title="Toggle sidebar"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>

            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              aria-label="Model"
              className="bg-zinc-900 border border-zinc-700/80 rounded-xl px-2 sm:px-2.5 py-1.5 text-xs sm:text-sm font-medium text-zinc-100 focus:outline-none focus:border-emerald-500 min-w-0 flex-1 md:flex-none max-w-full md:max-w-64 truncate"
            >
              {!models.length && <option value="">No model connected</option>}
              {models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

          </div>

          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            <label className="flex shrink-0 items-center gap-1 text-[10px] sm:text-xs text-zinc-400" title="Larger context windows need more RAM or VRAM. Start small on laptops.">
              <span className="sr-only">Context</span>
              <select
                ref={contextSelectRef}
                aria-label="Context window"
                value={numCtx}
                onChange={(e) => setNumCtx(Number(e.target.value) as (typeof CONTEXT_SIZES)[number])}
                className="bg-zinc-900 border border-zinc-800 rounded-lg px-1.5 py-1 text-zinc-200 focus:outline-none focus:border-emerald-500 text-xs"
              >
                {CONTEXT_SIZES.map((size) => <option key={size} value={size}>{size / 1024}K</option>)}
              </select>
            </label>

            <button
              type="button"
              onClick={() => contextSelectRef.current?.focus()}
              className="h-9 w-9 md:h-10 md:w-10 grid place-items-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition shrink-0"
              aria-label="Settings: focus context window"
              title="Settings — context window"
            >
              <Icon name="settings" className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMemoryModalOpen(true)}
              className="min-h-9 md:min-h-10 min-w-9 md:min-w-10 px-1.5 md:px-2.5 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 active:bg-purple-600/40 border border-purple-500/30 text-[11px] sm:text-xs font-medium text-purple-300 transition whitespace-nowrap shrink-0"
              aria-label={`Memory (${memories.length})`}
              title={`Memory (${memories.length})`}
            >
              <span aria-hidden="true">🧠</span><span className="hidden md:inline"> Memory ({memories.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSkillsModalOpen(true)}
              className="min-h-9 md:min-h-10 min-w-9 md:min-w-10 px-1.5 md:px-2.5 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 active:bg-amber-600/40 border border-amber-500/30 text-[11px] sm:text-xs font-medium text-amber-300 transition whitespace-nowrap shrink-0"
              aria-label={`Skills (${activeSkills.length} active, ${skills.length} total)`}
              title={`Skills (${activeSkills.length}/${skills.length})`}
            >
              <span aria-hidden="true">⚡</span><span className="hidden md:inline"> Skills ({activeSkills.length}/{skills.length})</span>
            </button>

            <div className="relative shrink-0" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((prev) => !prev)}
                disabled={!activeChat || activeChat.messages.length === 0}
                className="min-h-9 md:min-h-10 min-w-9 md:min-w-10 px-1.5 md:px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-700 disabled:opacity-40 border border-zinc-700/80 text-[11px] sm:text-xs font-medium text-zinc-200 transition whitespace-nowrap"
                aria-label="Export conversation"
                title="Export conversation"
              >
                <span className="inline-flex items-center gap-1"><Icon name="download" className="h-4 w-4" /><span className="hidden md:inline">Export</span><span className="hidden md:inline" aria-hidden="true">▾</span></span>
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-40 sm:w-44 rounded-xl bg-zinc-900 border border-zinc-700 shadow-xl py-1 z-50 text-xs">
                  <button
                    type="button"
                    onClick={() => exportChat('md')}
                    className="w-full text-left px-3.5 py-2.5 sm:py-2 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-2"><Icon name="markdown" className="h-4 w-4" /> Markdown</span>
                    <span className="text-zinc-500 font-mono">.md</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportChat('json')}
                    className="w-full text-left px-3.5 py-2.5 sm:py-2 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
                  >
                    <span>JSON Data</span>
                    <span className="text-zinc-500 font-mono">.json</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportChat('txt')}
                    className="w-full text-left px-3.5 py-2.5 sm:py-2 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
                  >
                    <span>Plain Text</span>
                    <span className="text-zinc-500 font-mono">.txt</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {ollamaError && (
          <div role="status" className="px-4 py-2 border-b border-amber-500/20 bg-amber-500/5 text-amber-200 text-xs sm:text-sm">
            {ollamaError} <span className="text-amber-200/70">Set OLLAMA_BASE_URL if Ollama is running on another host.</span>
          </div>
        )}

        {/* Chat Stream */}
        <div ref={streamRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 md:px-6 py-4 sm:py-6">
          <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6">
            {!activeChat || activeChat.messages.length === 0 ? (
              <div className="py-6 sm:py-10 md:py-14 flex flex-col items-center text-center">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] sm:text-xs font-medium mb-4">
                  <span>● Memory ({memories.length}) & Active Skills ({activeSkills.length}) Ready</span>
                </div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-white mb-2">
                  What are we building today?
                </h1>
                <p className="text-xs md:text-sm text-zinc-400 max-w-lg mb-6 sm:mb-8 px-2">
                  Use <span className="text-purple-300 font-medium">Memory</span> for permanent facts,{' '}
                  <span className="text-amber-300 font-medium">Skills</span> for toggleable workflows, and{' '}
                  <span className="text-zinc-200 font-medium">Export</span> to save chats.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full text-left">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      type="button"
                      key={item.title}
                      onClick={() => sendMessage(item.text)}
                      className="p-3.5 sm:p-4 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 active:bg-zinc-800 border border-zinc-800/90 hover:border-zinc-700 transition group"
                    >
                      <div className="text-sm font-semibold text-zinc-100 group-hover:text-emerald-400 transition mb-1">
                        {item.title} →
                      </div>
                      <div className="text-xs text-zinc-400 line-clamp-2">{item.text}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeChat.messages.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-2xl px-3.5 sm:px-4 md:px-5 py-3 sm:py-3.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-gradient-to-br from-blue-600/25 to-cyan-600/15 border border-blue-500/30 ml-auto max-w-[92%] sm:max-w-[88%] md:max-w-2xl text-zinc-100 whitespace-pre-wrap break-words'
                      : 'bg-zinc-900/90 border border-zinc-800/90 text-zinc-200 w-full'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] sm:text-[11px] uppercase tracking-wider text-zinc-500 mb-2 font-semibold gap-2">
                    <span className="truncate">{m.role === 'user' ? 'You' : selectedModel}</span>
                    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                      {m.content && (
                        <>
                          <button
                            type="button"
                            onClick={() => copyWholeMessage(m.content, i)}
                            className="px-1.5 sm:px-2 py-0.5 rounded bg-zinc-800/90 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 transition normal-case font-medium text-[10px] sm:text-[11px]"
                          >
                            <span className="inline-flex items-center gap-1"><Icon name="copy" className="h-3.5 w-3.5" /> {copiedMsgIdx === i ? 'Copied' : 'Copy'}</span>
                          </button>

                          {m.role === 'assistant' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadBlob(m.content, `response_${i + 1}.md`, 'text/markdown;charset=utf-8')
                                }
                                className="px-1.5 sm:px-2 py-0.5 rounded bg-zinc-800/90 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 transition normal-case font-medium text-[10px] sm:text-[11px]"
                              >
                                <span className="inline-flex items-center gap-1"><Icon name="download" className="h-3.5 w-3.5" /> .md</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => speakResponse(m.content, i)}
                                className="inline-flex items-center gap-1 text-zinc-400 hover:text-emerald-400 transition normal-case font-medium text-[11px] sm:text-xs px-1"
                                aria-label="Speak response"
                              >
                                <Icon name={speakingIdx === i ? 'volumeOff' : 'volume'} className="h-3.5 w-3.5" />
                                {speakingIdx === i ? 'Stop audio' : 'Read aloud'}
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {m.role === 'user' ? (
                    <div className="space-y-2">
                      {m.image && (
                        <img
                          src={m.image.dataUrl}
                          alt={`Attached image: ${m.image.name}`}
                          className="max-h-80 max-w-full rounded-xl object-contain"
                        />
                      )}
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none break-words">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          code: ({ className, children }) => (
                            <CodeBlock className={className}>{children}</CodeBlock>
                          ),
                        }}
                      >
                        {m.content || 'Thinking...'}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Bottom Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="px-2.5 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:p-3 md:p-4 border-t border-zinc-800/90 bg-zinc-950/95"
        >
          <div className="max-w-3xl mx-auto">
            {imageAttachment && (
              <div className="mb-2 inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 p-2 max-w-full">
                <img src={imageAttachment.dataUrl} alt="Selected image preview" className="h-12 w-12 rounded-lg object-cover" />
                <span className="min-w-0 truncate text-xs text-zinc-300">{imageAttachment.name}</span>
                <button
                  type="button"
                  onClick={() => setImageAttachment(null)}
                  className="shrink-0 rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  aria-label="Remove selected image"
                >
                  Remove
                </button>
              </div>
            )}
            {docName && (
              <div className="mb-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-700/50 text-xs text-emerald-300 max-w-full">
                <span className="truncate">File: {docName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setDocName('');
                    setDocChunks([]);
                    setDocRawText('');
                  }}
                  className="hover:text-white ml-1 shrink-0"
                  aria-label="Remove document"
                >
                  <Icon name="close" className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl p-2 sm:p-2.5 focus-within:border-zinc-500 transition">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleImageSelect}
                className="hidden"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.ts,.tsx,.js,.dart,.kt,.py,.rs,.json,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={`Ask ${selectedModel}...`}
                className="w-full bg-transparent px-1.5 py-2.5 text-base text-zinc-100 placeholder-zinc-500 focus:outline-none resize-none max-h-36 min-h-11"
              />

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 border-t border-zinc-800 pt-2">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={loading}
                className="min-h-10 px-2.5 sm:px-3 py-2 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 rounded-xl text-xs font-medium text-zinc-200 disabled:opacity-50 transition whitespace-nowrap shrink-0"
                aria-label="Attach image for analysis"
                title="Attach a PNG or JPEG for analysis with a vision model"
              >
                <span className="inline-flex items-center gap-1.5"><Icon name="image" /> Image</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="min-h-10 px-2.5 sm:px-3 py-2 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 rounded-xl text-xs font-medium text-zinc-200 disabled:opacity-50 transition whitespace-nowrap shrink-0"
              >
                <span className="inline-flex items-center gap-1.5"><Icon name="file" /> {uploading ? 'Adding' : 'File'}</span>
              </button>

              <button
                type="button"
                onClick={startVoiceInput}
                className={`min-h-10 px-2 rounded-xl text-xs font-medium transition shrink-0 ${
                  listening
                    ? 'bg-red-600 text-white animate-pulse'
                    : 'bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300'
                }`}
                aria-label="Voice input"
              >
                <span className="inline-flex items-center gap-1.5"><Icon name="mic" /> Voice</span>
              </button>

              <div className="flex-1" />

              {loading ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="min-h-10 px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-medium text-xs sm:text-sm rounded-xl transition shrink-0"
                >
                  <span className="inline-flex items-center gap-1.5"><Icon name="stop" /> Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() && !imageAttachment}
                  className="min-h-10 px-3 sm:px-4 py-2 bg-white text-black font-semibold text-xs sm:text-sm rounded-xl hover:bg-zinc-200 active:bg-zinc-300 disabled:opacity-30 transition shrink-0"
                >
                  <span className="inline-flex items-center gap-1.5"><Icon name="send" /> Send</span>
                </button>
              )}
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
