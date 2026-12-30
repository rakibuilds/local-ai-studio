'use client';

import Icon from './Icon';

// Props are supplied by the composition page so UI stays independent of app state.
export default function SkillsModal(props: any) {
  const { skillsModalOpen, setSkillsModalOpen, newSkillName, setNewSkillName, newSkillInstruction, setNewSkillInstruction, addSkill, skills, toggleSkill, deleteSkill } = props;
  return <>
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
                <h2 className="text-base font-bold text-white">Custom Skills</h2>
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
                  No custom skills yet. Create your first skill above and toggle it on anytime.
                </div>
              ) : (
                skills.map((skill: import('@/lib/types').CustomSkill) => (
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


  </>;
}
