'use client';

import Icon from './Icon';

// Props are supplied by the composition page so UI stays independent of app state.
export default function Composer(props: any) {
  const { sendMessage, imageAttachment, setImageAttachment, docName, setDocName, setDocChunks, setDocRawText, imageInputRef, fileInputRef, handleImageSelect, handleFileUpload, textareaRef, input, setInput, uploading, startVoiceInput, listening, loading, stopGeneration, MODE_META, mode, selectedModel } = props;
  return <>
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
                <img
                  src={imageAttachment.path ?? imageAttachment.dataUrl ?? ''}
                  alt="Selected image preview"
                  className="h-12 w-12 rounded-lg object-cover"
                />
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
                placeholder={`${MODE_META[mode].label} mode - ask anything...`}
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
  </>;
}