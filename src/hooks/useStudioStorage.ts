import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatSession, CustomSkill } from '@/lib/types';

export default function useStudioStorage() {
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [memories, setMemories] = useState<string[]>([]);
  const [skills, setSkills] = useState<CustomSkill[]>([]);
  const [activeId, setActiveId] = useState('');
  const chatsRef = useRef<ChatSession[]>([]);
  const memoriesRef = useRef<string[]>([]);
  const skillsRef = useRef<CustomSkill[]>([]);

  useEffect(() => { chatsRef.current = chats; }, [chats]);
  useEffect(() => { memoriesRef.current = memories; }, [memories]);
  useEffect(() => { skillsRef.current = skills; }, [skills]);

  const persistToDisk = useCallback(async (nextChats?: ChatSession[], nextMemories?: string[], nextSkills?: CustomSkill[]) => {
    try {
      await fetch('/api/storage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chats: nextChats ?? chatsRef.current, memories: nextMemories ?? memoriesRef.current, skills: nextSkills ?? skillsRef.current }),
      });
    } catch {}
  }, []);

  useEffect(() => {
    fetch('/api/storage').then((response) => response.json()).then((data) => {
      if (Array.isArray(data.chats) && data.chats.length) {
        setChats(data.chats);
        setActiveId(data.chats[0].id);
      }
      if (Array.isArray(data.memories)) setMemories(data.memories);
      if (Array.isArray(data.skills)) setSkills(data.skills);
    }).catch(() => {});
  }, []);

  return { chats, setChats, memories, setMemories, skills, setSkills, activeId, setActiveId, persistToDisk };
}
