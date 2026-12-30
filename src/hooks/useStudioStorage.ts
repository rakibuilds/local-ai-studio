import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatSession, CustomSkill } from '@/lib/types';

const ACTIVE_KEY = 'activeChatId';

export default function useStudioStorage() {
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [memories, setMemories] = useState<string[]>([]);
  const [skills, setSkills] = useState<CustomSkill[]>([]);
  const [activeId, setActiveIdState] = useState<string>(() => {
    try { return localStorage.getItem(ACTIVE_KEY) ?? ''; } catch { return ''; }
  });
  const [storageError, setStorageError] = useState('');
  const hydratedRef = useRef(false);
  const chatsRef = useRef<ChatSession[]>([]);
  const memoriesRef = useRef<string[]>([]);
  const skillsRef = useRef<CustomSkill[]>([]);

  // Wrap setActiveId so every change is persisted to localStorage
  const setActiveId = useCallback((id: string) => {
    setActiveIdState(id);
    try { localStorage.setItem(ACTIVE_KEY, id); } catch {}
  }, []);

  useEffect(() => { chatsRef.current = chats; }, [chats]);
  useEffect(() => { memoriesRef.current = memories; }, [memories]);
  useEffect(() => { skillsRef.current = skills; }, [skills]);

  const persistToDisk = useCallback(
    async (nextChats?: ChatSession[], nextMemories?: string[], nextSkills?: CustomSkill[]) => {
      // never save over data that has not loaded
      if (!hydratedRef.current) return;
      try {
        const rawChats = nextChats ?? chatsRef.current;
        // Never persist blank chats — only chats with at least one message
        const chatsToSave = rawChats.filter((c) => c.messages.length > 0);
        const res = await fetch('/api/storage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chats: chatsToSave,
            memories: nextMemories ?? memoriesRef.current,
            skills: nextSkills ?? skillsRef.current,
          }),
        });
        if (!res.ok) throw new Error();
        setStorageError('');
      } catch {
        setStorageError('Could not save your chats.');
      }
    },
    []
  );

  useEffect(() => {
    fetch('/api/storage')
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data.chats)) {
          // Drop any legacy blank chats from disk
          const nonEmpty = (data.chats as ChatSession[]).filter((c) => c.messages.length > 0);
          if (nonEmpty.length) {
            setChats(nonEmpty);
            // Restore the last viewed chat if it still exists; otherwise pick the newest
            let saved = '';
            try { saved = localStorage.getItem(ACTIVE_KEY) ?? ''; } catch {}
            const target = nonEmpty.find((c) => c.id === saved) ?? nonEmpty[0];
            setActiveId(target.id);
          }
        }
        if (Array.isArray(data.memories)) setMemories(data.memories);
        if (Array.isArray(data.skills)) setSkills(data.skills);
        hydratedRef.current = true;
      })
      .catch(() => setStorageError('Could not load saved chats. Saving is off; reload to retry.'));
  }, [setActiveId]);

  const addMemory = useCallback(
    (value: string) => {
      const text = value.trim();
      if (!text) return false;
      const next = [...memoriesRef.current, text];
      setMemories(next);
      void persistToDisk(undefined, next);
      return true;
    },
    [persistToDisk]
  );

  const removeMemory = useCallback(
    (index: number) => {
      const next = memoriesRef.current.filter((_, i) => i !== index);
      setMemories(next);
      void persistToDisk(undefined, next);
    },
    [persistToDisk]
  );

  const addSkill = useCallback(
    (name: string, instruction: string) => {
      if (!name.trim() || !instruction.trim()) return false;
      const next = [
        { id: Date.now().toString(), name: name.trim(), instruction: instruction.trim(), active: true },
        ...skillsRef.current,
      ];
      setSkills(next);
      void persistToDisk(undefined, undefined, next);
      return true;
    },
    [persistToDisk]
  );

  const toggleSkill = useCallback(
    (id: string) => {
      const next = skillsRef.current.map((skill) =>
        skill.id === id ? { ...skill, active: !skill.active } : skill
      );
      setSkills(next);
      void persistToDisk(undefined, undefined, next);
    },
    [persistToDisk]
  );

  const deleteSkill = useCallback(
    (id: string) => {
      const next = skillsRef.current.filter((skill) => skill.id !== id);
      setSkills(next);
      void persistToDisk(undefined, undefined, next);
    },
    [persistToDisk]
  );

  const createNewChat = useCallback(() => {
    const chat: ChatSession = {
      id: Date.now().toString(),
      title: 'New Session',
      messages: [],
      updatedAt: Date.now(),
    };
    const next = [chat, ...chatsRef.current];
    setChats(next);
    setActiveId(chat.id);
    // Not persisted here — useChatStream persists after the first message lands
    return chat.id;
  }, [setActiveId]);

  const deleteChat = useCallback(
    (id: string) => {
      const next = chatsRef.current.filter((chat) => chat.id !== id);
      setChats(next);
      setActiveIdState((current) => {
        const nextId = current === id ? next[0]?.id ?? '' : current;
        try { localStorage.setItem(ACTIVE_KEY, nextId); } catch {}
        return nextId;
      });
      void persistToDisk(next);
    },
    [persistToDisk]
  );

  return {
    chats,
    setChats,
    memories,
    setMemories,
    skills,
    setSkills,
    activeId,
    setActiveId,
    persistToDisk,
    storageError,
    addMemory,
    removeMemory,
    addSkill,
    toggleSkill,
    deleteSkill,
    createNewChat,
    deleteChat,
  };
}