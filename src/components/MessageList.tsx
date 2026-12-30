'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Icon from './Icon';
import CodeBlock from './CodeBlock';
import type { ChatSession } from '@/lib/types';

// Props are supplied by the composition page so UI stays independent of app state.
export default function MessageList(props: any) {
  const {
    streamRef, activeChat, mode, MODE_META, memories, activeSkills, STARTER_PROMPTS,
    sendMessage, selectedModel, copyWholeMessage, copiedMsgIdx, downloadBlob,
    speakResponse, speakingIdx, bottomRef,
    regenerate, selectVariant, loading,
  } = props;

  return <>
        {/* Chat Stream */}
        <div ref={streamRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2.5 sm:px-3 md:px-6 py-3 sm:py-4 md:py-6">
          <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6">
            {!activeChat || activeChat.messages.length === 0 ? (
              <div className="py-6 sm:py-10 md:py-14 flex flex-col items-center text-center">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] sm:text-xs font-medium mb-4">
                  <span>{MODE_META[mode].label} mode - Memory ({memories.length}) - Skills ({activeSkills.length})</span>
                </div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-white mb-2">
                  {mode === 'coding' && 'What are we building today?'}
                  {mode === 'science' && 'What shall we explore?'}
                  {mode === 'daily' && 'How can I help with your day?'}
                  {mode === 'general' && 'Ask me anything.'}
                </h1>
                <p className="text-xs md:text-sm text-zinc-400 max-w-lg mb-6 sm:mb-8 px-2">
                  {MODE_META[mode].hint}. Use <span className="text-purple-300 font-medium">Memory</span> for permanent facts,{' '}
                  <span className="text-amber-300 font-medium">Skills</span> for toggleable workflows, and{' '}
                  <span className="text-zinc-200 font-medium">Export</span> to save chats.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full text-left">
                  {STARTER_PROMPTS[mode].map((item: { title: string; text: string }) => (
                    <button
                      type="button"
                      key={item.title}
                      onClick={() => sendMessage(item.text)}
                      className="p-3 sm:p-4 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 active:bg-zinc-800 border border-zinc-800/90 hover:border-zinc-700 transition group"
                    >
                      <div className="text-sm font-semibold text-zinc-100 group-hover:text-emerald-400 transition mb-1">
                        {item.title}
                      </div>
                      <div className="text-xs text-zinc-400 line-clamp-2">{item.text}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeChat.messages.map((m: import('@/lib/types').Message, i: number) => {
                const variants = m.variants ?? (m.content ? [m.content] : ['']);
                const selected = m.selectedVariant ?? 0;
                const hasMultiple = variants.length > 1;
                const isLastAssistant = m.role === 'assistant' && i === activeChat.messages.length - 1;

                // USER — rounded bubble, right-aligned
                if (m.role === 'user') {
                  return (
                    <div key={i} className="flex justify-end">
                      <div className="rounded-2xl px-3.5 sm:px-4 md:px-5 py-2.5 sm:py-3 text-[13px] sm:text-sm leading-relaxed bg-gradient-to-br from-blue-600/30 to-cyan-600/20 border border-blue-500/30 max-w-[92%] sm:max-w-[88%] md:max-w-2xl text-zinc-100 whitespace-pre-wrap break-words">
                        {m.image && (
                          <img
                            src={m.image.path ?? m.image.dataUrl ?? ''}
                            alt={`Attached image: ${m.image.name}`}
                            className="max-h-72 sm:max-h-80 max-w-full rounded-xl object-contain mb-2"
                          />
                        )}
                        <p className="whitespace-pre-wrap">{m.content}</p>
                      </div>
                    </div>
                  );
                }

                // ASSISTANT — no card, just text on the background (DeepSeek/ChatGPT style)
                return (
                  <div key={i} className="w-full">
                    {/* Header: model name + Copy + .md */}
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] uppercase tracking-wider text-zinc-500 mb-1.5 sm:mb-2 font-semibold gap-2">
                      <span className="truncate">{selectedModel}</span>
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
                            <button
                              type="button"
                              onClick={() =>
                                downloadBlob(m.content, `response_${i + 1}.md`, 'text/markdown;charset=utf-8')
                              }
                              className="px-1.5 sm:px-2 py-0.5 rounded bg-zinc-800/90 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 transition normal-case font-medium text-[10px] sm:text-[11px]"
                            >
                              <span className="inline-flex items-center gap-1"><Icon name="download" className="h-3.5 w-3.5" /> .md</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Answer text — no box */}
                    <div className="prose prose-invert prose-sm max-w-none break-words text-[13px] sm:text-sm leading-relaxed">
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

                    {/* Bottom bar: variant counter + Read aloud + red refresh — last assistant only */}
                    {isLastAssistant && (
                      <div className="flex flex-wrap items-center gap-2 mt-2.5 sm:mt-3">
                        {hasMultiple && (
                          <div className="inline-flex items-center gap-1 rounded-lg bg-zinc-800/60 px-1 py-0.5">
                            <button
                              type="button"
                              onClick={() => selectVariant(i, Math.max(0, selected - 1))}
                              disabled={selected <= 0 || loading}
                              className="px-1.5 py-0.5 text-zinc-300 hover:text-white disabled:opacity-30 transition"
                              aria-label="Previous answer"
                            >
                              {'<'}
                            </button>
                            <span className="text-[11px] text-zinc-400 tabular-nums px-1">
                              {selected + 1} / {variants.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => selectVariant(i, Math.min(variants.length - 1, selected + 1))}
                              disabled={selected >= variants.length - 1 || loading}
                              className="px-1.5 py-0.5 text-zinc-300 hover:text-white disabled:opacity-30 transition"
                              aria-label="Next answer"
                            >
                              {'>'}
                            </button>
                          </div>
                        )}

                        {/* Read aloud — round icon button */}
                        <button
                          type="button"
                          onClick={() => speakResponse(m.content, i)}
                          className={`h-7 w-7 grid place-items-center rounded-full border transition ${
                            speakingIdx === i
                              ? 'bg-emerald-600/25 border-emerald-500/50 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                              : 'bg-zinc-800/80 hover:bg-zinc-700 active:bg-zinc-600 border-zinc-700/70 text-zinc-300'
                          }`}
                          aria-label={speakingIdx === i ? 'Stop audio' : 'Read aloud'}
                          title={speakingIdx === i ? 'Stop audio' : 'Read aloud'}
                        >
                          <Icon
                            name={speakingIdx === i ? 'volumeOff' : 'volume'}
                            className="h-3.5 w-3.5"
                          />
                        </button>

                        {/* Regenerate — red round refresh icon */}
                        <button
                          type="button"
                          onClick={regenerate}
                          disabled={loading}
                          className="h-7 w-7 grid place-items-center rounded-full bg-red-600/20 hover:bg-red-600/35 active:bg-red-600/50 border border-red-500/40 text-red-400 hover:text-red-300 disabled:opacity-40 transition shadow-[0_0_8px_rgba(239,68,68,0.25)] hover:shadow-[0_0_12px_rgba(239,68,68,0.45)]"
                          aria-label="Regenerate answer"
                          title="Regenerate"
                        >
                          <Icon
                            name="refresh"
                            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                          />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>
        </div>
  </>;
}