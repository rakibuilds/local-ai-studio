'use client';

import Icon from './Icon';
import { CONTEXT_SIZES } from '@/lib/types';
import { PhoneLinkButton } from './PhoneLinkModal';

// Props are supplied by the composition page so UI stays independent of app state.
export default function Header(props: any) {
  const {
    contextSelectRef, setSidebarVisible, setSidebarOpen, models, selectedModel,
    setSelectedModel, numCtx, setNumCtx, memories, setMemoryModalOpen,
    activeSkills, skills, setSkillsModalOpen, exportMenuRef, exportMenuOpen,
    setExportMenuOpen, activeChat, exportChat, ollamaError,
  } = props;

  return <>
        {/* Top Header Navbar */}
        <header className="border-b border-zinc-800/90 bg-zinc-950/90 backdrop-blur-md px-2 sm:px-4 md:px-5 py-2 flex items-center gap-1.5 md:gap-2 relative z-20 min-w-0">
          <div className="flex items-center gap-1.5 md:gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                if (window.matchMedia('(min-width: 768px)').matches) {
                  setSidebarVisible((visible: boolean) => !visible);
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

            {/* Model select — sizes to content, doesn't stretch */}
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              aria-label="Model"
              className="bg-zinc-900 border border-zinc-700/80 rounded-xl px-2 sm:px-2.5 py-1.5 text-xs sm:text-sm font-medium text-zinc-100 focus:outline-none focus:border-emerald-500 min-w-0 max-w-[45vw] md:max-w-64 truncate"
            >
              {!models.length && <option value="">No model</option>}
              {models.map((m: string) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            {/* Context select — visible on mobile too, compact */}
            <label
              className="flex shrink-0 items-center gap-1 text-[10px] sm:text-xs text-zinc-400"
              title="Larger context windows need more RAM or VRAM. Start small on laptops."
            >
              <span className="sr-only">Context</span>
              <select
                ref={contextSelectRef}
                aria-label="Context window"
                value={numCtx}
                onChange={(e) => setNumCtx(Number(e.target.value) as (typeof CONTEXT_SIZES)[number])}
                className="bg-zinc-900 border border-zinc-800 rounded-lg px-1 py-1 text-zinc-200 focus:outline-none focus:border-emerald-500 text-[11px] sm:text-xs"
              >
                {CONTEXT_SIZES.map((size) => <option key={size} value={size}>{size / 1024}K</option>)}
              </select>
            </label>

            {/* Settings — desktop only */}
            <button
              type="button"
              onClick={() => contextSelectRef.current?.focus()}
              className="hidden md:grid h-10 w-10 place-items-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition shrink-0"
              aria-label="Settings: focus context window"
              title="Settings - context window"
            >
              <Icon name="settings" className="h-4 w-4" />
            </button>

            {/* Phone Link + Offline QR Code Modal */}
            <PhoneLinkButton />

            {/* Memory — emoji on mobile, full text on desktop */}
            <button
              type="button"
              onClick={() => setMemoryModalOpen(true)}
              className="min-h-9 md:min-h-10 min-w-9 md:min-w-10 px-1.5 md:px-2.5 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 active:bg-purple-600/40 border border-purple-500/30 text-[11px] sm:text-xs font-medium text-purple-300 transition whitespace-nowrap shrink-0"
              aria-label={`Memory (${memories.length})`}
              title={`Memory (${memories.length})`}
            >
              <span className="hidden md:inline">Memory ({memories.length})</span>
              <span className="md:hidden inline-flex items-center gap-0.5">
                <span aria-hidden="true">🧠</span>
                <span>{memories.length}</span>
              </span>
            </button>

            {/* Skills — emoji on mobile, full text on desktop */}
            <button
              type="button"
              onClick={() => setSkillsModalOpen(true)}
              className="min-h-9 md:min-h-10 min-w-9 md:min-w-10 px-1.5 md:px-2.5 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 active:bg-amber-600/40 border border-amber-500/30 text-[11px] sm:text-xs font-medium text-amber-300 transition whitespace-nowrap shrink-0"
              aria-label={`Skills (${activeSkills.length} active, ${skills.length} total)`}
              title={`Skills (${activeSkills.length}/${skills.length})`}
            >
              <span className="hidden md:inline">Skills ({activeSkills.length}/{skills.length})</span>
              <span className="md:hidden inline-flex items-center gap-0.5">
                <span aria-hidden="true">⚡</span>
                <span>{activeSkills.length}/{skills.length}</span>
              </span>
            </button>

            <div className="relative shrink-0" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((prev: boolean) => !prev)}
                disabled={!activeChat || activeChat.messages.length === 0}
                className="min-h-9 md:min-h-10 min-w-9 md:min-w-10 px-1.5 md:px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-700 disabled:opacity-40 border border-zinc-700/80 text-[11px] sm:text-xs font-medium text-zinc-200 transition whitespace-nowrap"
                aria-label="Export conversation"
                title="Export conversation"
              >
                <span className="inline-flex items-center gap-1">
                  <Icon name="download" className="h-4 w-4" />
                  <span className="hidden md:inline">Export</span>
                </span>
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
  </>;
}
