'use client';

import Icon from './Icon';

// Props are supplied by the composition page so UI stays independent of app state.
export default function MemoryModal(props: any) {
  const { memoryModalOpen, setMemoryModalOpen, memories, newMemory, setNewMemory, addMemory, removeMemory } = props;
  return <>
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
                <h2 className="text-base font-bold text-white">Persistent AI Memory</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Saved to <code className="text-emerald-400">data\studio.json</code> â€” remembered across every chat and device.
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
                  No memories saved yet. Add facts or preferences you want the AI to always remember.
                </div>
              ) : (
                memories.map((mem: string, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-200"
                  >
                    <span className="break-words min-w-0">- {mem}</span>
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


  </>;
}
