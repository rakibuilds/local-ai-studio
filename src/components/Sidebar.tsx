'use client';

import { useEffect, useState, useMemo } from 'react';
import Icon from './Icon';
import type { ChatSession } from '@/lib/types';

function formatDayLabel(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const t = d.getTime();

  if (t >= startOfToday) return 'Today';
  if (t >= startOfYesterday) return 'Yesterday';
  const diffDays = Math.floor((startOfToday - t) / 86_400_000);
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: 'long' });
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

type SidebarProps = {
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
  sidebarVisible: boolean;
  chats: ChatSession[];
  activeId: string;
  setActiveId: (id: string) => void;
  numCtx: number;
  createNewChat: () => void;
  deleteChat: (id: string, e: React.MouseEvent) => void;
  streamingChatId: string | null;
};

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  sidebarVisible,
  chats,
  activeId,
  setActiveId,
  numCtx,
  createNewChat,
  deleteChat,
  streamingChatId,
}: SidebarProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Group chats by day label, preserving newest-first order
  const groups = useMemo(() => {
    const visible = chats.filter((c) => c.messages.length > 0 || c.id === activeId);
    if (!mounted) {
      // Before hydration, render a single ungrouped list (no date labels)
      return [{ label: '', chats: visible }];
    }
    const map = new Map<string, ChatSession[]>();
    for (const chat of visible) {
      const label = formatDayLabel(chat.updatedAt);
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(chat);
    }
    return Array.from(map.entries()).map(([label, items]) => ({ label, chats: items }));
  }, [chats, activeId, mounted]);

  return (
    <>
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
        aria-hidden={!sidebarVisible}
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
            <img src="/icon.png" alt="" className="h-8 w-8 rounded-xl object-cover shadow-md shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-white truncate">Local AI Studio</div>
              <div className="text-[10px] text-emerald-400 font-medium">Disk Synced - Offline</div>
            </div>
          </button>
          <div className="hidden md:flex items-center gap-2.5 min-w-0 flex-1">
            <img src="/icon.png" alt="" className="h-8 w-8 rounded-xl object-cover shadow-md shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-white truncate">Local AI Studio</div>
              <div className="text-[10px] text-emerald-400 font-medium">Disk Synced - Offline</div>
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

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {chats.length === 0 ? (
            <div className="text-xs text-zinc-600 px-2 py-4">No saved chats yet. Start typing below.</div>
          ) : (
            groups.map((group, gi) => (
              <div key={group.label + gi}>
                {group.label && (
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold px-2 mb-1">
                    {group.label}
                  </div>
                )}
                <div className="space-y-1">
                  {group.chats.map((chat) => (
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
                          {streamingChatId === chat.id && (
                            <span
                              className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0 ring-2 ring-emerald-500/30"
                              aria-label="Streaming in this chat"
                            />
                          )}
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
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-3 mt-2 border-t border-zinc-800/80 text-xs text-zinc-500 flex items-center justify-between px-1">
          <span>Saved to local disk</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Synced
          </span>
        </div>
      </aside>
    </>
  );
}