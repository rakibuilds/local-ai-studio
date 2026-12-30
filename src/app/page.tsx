'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { DocChunk } from '@/lib/rag';
import { CONTEXT_SIZES } from '@/lib/types';
import { copyText, downloadBlob, exportConversation } from '@/lib/export';
import type { ImageAttachment } from '@/lib/types';
import useStudioStorage from '@/hooks/useStudioStorage';
import useModels from '@/hooks/useModels';
import useVoice from '@/hooks/useVoice';
import useChatStream from '@/hooks/useChatStream';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import MessageList from '@/components/MessageList';
import Composer from '@/components/Composer';
import MemoryModal from '@/components/MemoryModal';
import SkillsModal from '@/components/SkillsModal';

type ChatMode = 'coding' | 'science' | 'daily' | 'general';

const MODE_META: Record<ChatMode, { label: string; hint: string; system: string }> = {
  coding: {
    label: 'Coding',
    hint: 'Build, debug, refactor',
    system: 'You are a senior software engineer. Prefer clean, typed, testable code. Explain trade-offs briefly.',
  },
  science: {
    label: 'Science',
    hint: 'Physics, bio, chemistry, math',
    system: 'You are a patient science tutor. Explain concepts step by step, cite formulas, and flag assumptions.',
  },
  daily: {
    label: 'Daily Life',
    hint: 'Plans, advice, writing, health',
    system: 'You are a practical, friendly life assistant. Give concrete, safe, actionable advice. Never give medical/legal advice without a disclaimer.',
  },
  general: {
    label: 'General',
    hint: 'Anything else',
    system: 'You are a helpful, accurate local AI assistant.',
  },
};

const STARTER_PROMPTS: Record<ChatMode, { title: string; text: string }[]> = {
  coding: [
    { title: 'Build a Next.js Feature', text: 'Write a typed Next.js App Router API route with clean error handling.' },
    { title: 'Create a Flutter Screen', text: 'Build a responsive Flutter screen with loading state and clean state management.' },
    { title: 'Debug & Refactor Code', text: 'Review my pasted code for bugs, edge cases, and cleaner architecture.' },
    { title: 'Analyze Uploaded File', text: 'Summarize the key details and structure from my attached document.' },
  ],
  science: [
    { title: 'Explain a Concept', text: 'Explain how mRNA vaccines work in simple terms, with a diagram in markdown.' },
    { title: 'Solve a Physics Problem', text: 'A 2 kg block slides down a 30° frictionless incline from rest. Find its speed after 5 m.' },
    { title: 'Chemistry Help', text: 'Balance this redox reaction and explain the half-reactions: Fe2+ + MnO4- -> Fe3+ + Mn2+ (acidic).' },
    { title: 'Math Proof', text: 'Prove that the square root of 2 is irrational using contradiction.' },
  ],
  daily: [
    { title: 'Plan My Week', text: 'Help me plan a balanced week: 3 workouts, 2 study blocks, 1 social evening. I wake at 7am.' },
    { title: 'Write an Email', text: 'Draft a polite email asking my landlord to fix a leaking kitchen tap.' },
    { title: 'Meal Ideas', text: 'Suggest 5 high-protein vegetarian dinners I can cook in under 30 minutes.' },
    { title: 'Travel Checklist', text: 'Make a packing checklist for a 4-day winter trip to a cold city.' },
  ],
  general: [
    { title: 'Summarize Text', text: 'Summarize the following text in 5 bullet points:' },
    { title: 'Brainstorm Ideas', text: 'Give me 10 creative names for a local AI assistant app.' },
    { title: 'Explain Simply', text: 'Explain how the internet works as if I were 12.' },
    { title: 'Compare Options', text: 'Compare 3 options for learning a new language and recommend one.' },
  ],
};

export default function CustomOllamaStudio() {
  const { models, selectedModel, setSelectedModel, ollamaError } = useModels();
  const [numCtx, setNumCtx] = useState<(typeof CONTEXT_SIZES)[number]>(8192);
  const [mode, setMode] = useState<ChatMode>('coding');

  const { chats, setChats, memories, skills, setSkills, activeId, setActiveId, persistToDisk, addMemory: addStoredMemory, removeMemory, addSkill: addStoredSkill, toggleSkill, deleteSkill, createNewChat: createStoredChat, deleteChat: deleteStoredChat } = useStudioStorage();

  const [newMemory, setNewMemory] = useState('');
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillInstruction, setNewSkillInstruction] = useState('');
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);

  const [input, setInput] = useState('');
  const [imageAttachment, setImageAttachment] = useState<ImageAttachment | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(true);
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
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const contextSelectRef = useRef<HTMLSelectElement>(null);

  const { loading, streamingChatId, send, regenerate, selectVariant, stop: stopGeneration } = useChatStream({
    chats, setChats, activeId, setActiveId, memories, skills,
    model: selectedModel, numCtx, docName, docRawText, docChunks, persistToDisk,
  });

  const activeChat = useMemo(() => chats.find((c) => c.id === activeId), [chats, activeId]);
  const activeSkills = useMemo(() => skills.filter((s) => s.active), [skills]);

  const { listening, speakingIdx, startVoiceInput, speakResponse } = useVoice((transcript) => {
    setInput((previous) => (previous ? `${previous} ${transcript}` : transcript));
  }, activeId);

  const sendMessage = (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if ((!text && !imageAttachment) || loading || !selectedModel) return;
    send(text, imageAttachment);
    if (!overrideText) setInput('');
    setImageAttachment(null);
  };

  useEffect(() => {
    const el = streamRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    if (nearBottom || !loading) {
      bottomRef.current?.scrollIntoView({ behavior: loading ? 'auto' : 'smooth' });
    }
  }, [chats, loading]);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!exportMenuRef.current?.contains(e.target as Node)) setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [exportMenuOpen]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 144)}px`;
  }, [input]);

  const addMemory = () => { if (addStoredMemory(newMemory)) setNewMemory(''); };
  const addSkill = () => {
    if (addStoredSkill(newSkillName, newSkillInstruction)) {
      setNewSkillName('');
      setNewSkillInstruction('');
    }
  };
  const createNewChat = () => { createStoredChat(); setSidebarOpen(false); };
  const deleteChat = (id: string, event: React.MouseEvent) => { event.stopPropagation(); deleteStoredChat(id); };

  const copyWholeMessage = async (content: string, idx: number) => {
    if (await copyText(content)) {
      setCopiedMsgIdx(idx);
      setTimeout(() => setCopiedMsgIdx(null), 1800);
    }
  };

  const exportChat = (format: 'md' | 'json' | 'txt') => {
    if (!activeChat || activeChat.messages.length === 0) return;
    exportConversation(format, {
      title: activeChat.title,
      model: selectedModel,
      contextWindow: numCtx,
      memories,
      activeSkills: activeSkills.map((skill) => skill.name),
      messages: activeChat.messages,
    });
    setExportMenuOpen(false);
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

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Could not upload image.');
        e.target.value = '';
        return;
      }
      setImageAttachment({ name: data.name, path: data.path });
    } catch {
      alert('Could not upload image.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex h-[100dvh] min-h-0 bg-[#09090b] text-zinc-100 font-sans overflow-hidden">
      <MemoryModal {...{ memoryModalOpen, setMemoryModalOpen, memories, newMemory, setNewMemory, addMemory, removeMemory }} />
      <SkillsModal {...{ skillsModalOpen, setSkillsModalOpen, newSkillName, setNewSkillName, newSkillInstruction, setNewSkillInstruction, addSkill, skills, toggleSkill, deleteSkill }} />
      <Sidebar {...{
        sidebarOpen, setSidebarOpen, sidebarVisible, chats, activeId, setActiveId,
        numCtx, createNewChat, deleteChat, streamingChatId,
      }} />
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        <Header {...{ contextSelectRef, setSidebarVisible, setSidebarOpen, models, selectedModel, setSelectedModel, numCtx, setNumCtx, memories, setMemoryModalOpen, activeSkills, skills, setSkillsModalOpen, exportMenuRef, exportMenuOpen, setExportMenuOpen, activeChat, exportChat, ollamaError }} />
        {/* Mode Switcher */}
        <div className="border-b border-zinc-800/80 bg-zinc-950/80 px-2 sm:px-4 md:px-6 py-2 sm:py-2.5">
          <div
            role="tablist"
            aria-label="Chat mode"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 max-w-2xl mx-auto"
          >
            {(Object.keys(MODE_META) as ChatMode[]).map((key) => {
              const meta = MODE_META[key];
              const active = mode === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-pressed={active}
                  onClick={() => setMode(key)}
                  title={meta.hint}
                  className={`min-h-12 sm:min-h-14 flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-xl border text-center transition ${
                    active
                      ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-semibold leading-tight whitespace-nowrap">
                    {meta.label}
                  </span>
                  <span className="text-[10px] leading-tight text-zinc-500 hidden sm:block whitespace-nowrap">
                    {meta.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <MessageList {...{
          streamRef, activeChat, mode, MODE_META, memories, activeSkills,
          STARTER_PROMPTS, sendMessage, selectedModel, copyWholeMessage,
          copiedMsgIdx, downloadBlob, speakResponse, speakingIdx, bottomRef,
          regenerate, selectVariant, loading,
        }} />
        <Composer {...{
          sendMessage, imageAttachment, setImageAttachment, docName, setDocName,
          setDocChunks, setDocRawText, imageInputRef, fileInputRef, handleImageSelect,
          handleFileUpload, textareaRef, input, setInput, uploading, startVoiceInput,
          listening, loading, stopGeneration, MODE_META, mode, selectedModel,
        }} />
      </main>
    </div>
  );
}