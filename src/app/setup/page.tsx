'use client';

import { useState } from 'react';

const STEPS = [
  {
    number: 1,
    title: 'Clone the repository',
    description: 'Clone the project to create its local folder, or open the folder if you already have the source. You can also download a ZIP from the repository page.',
    command: 'git clone https://github.com/rakibuilds/local-ai-studio.git\ncd local-ai-studio',
    link: { label: 'Project repository', href: 'https://github.com/rakibuilds/local-ai-studio' },
  },
  {
    number: 2,
    title: 'Install Node.js',
    description: 'Install Node.js 20.9 or newer. This also installs npm, which the project uses for its dependencies.',
    command: 'node --version\nnpm --version',
    link: { label: 'Get Node.js', href: 'https://nodejs.org/' },
  },
  {
    number: 3,
    title: 'Install and start Ollama',
    description: 'Install Ollama for your operating system. Start its desktop app or service; if it is not running, use the command below in another terminal.',
    command: 'ollama serve',
    link: { label: 'Get Ollama', href: 'https://ollama.com/download' },
  },
  {
    number: 4,
    title: 'Install project dependencies',
    description: 'Run this once while online, or use a prepared local npm cache/dependency folder on a disconnected computer.',
    command: 'npm ci',
  },
];

const MODEL_OPTIONS = [
  { ram: '4 to 8 GB', name: 'qwen2.5:0.5b', command: 'ollama pull qwen2.5:0.5b', note: 'Small starting model. Leave memory for the operating system.' },
  { ram: '8 to 16 GB', name: 'qwen2.5:3b', command: 'ollama pull qwen2.5:3b', note: 'A larger option; speed depends on the processor and available memory.' },
  { ram: '16 to 32 GB', name: 'qwen2.5-coder:7b', command: 'ollama pull qwen2.5-coder:7b', note: 'Coding model example. Quantization and GPU memory affect fit.' },
  { ram: '32 GB+', name: 'qwen2.5-coder:32b', command: 'ollama pull qwen2.5-coder:32b', note: 'Large model example. Check free RAM/VRAM and disk space first.' },
];

export default function SetupPage() {
  const [selectedRam, setSelectedRam] = useState(MODEL_OPTIONS[0].ram);
  const [copied, setCopied] = useState('');
  const model = MODEL_OPTIONS.find((option) => option.ram === selectedRam) ?? MODEL_OPTIONS[0];

  const copy = async (value: string, id: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied(''), 1500);
    } catch {
      setCopied('');
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#09090b] text-zinc-100 font-sans">
      <header className="border-b border-zinc-800/90 bg-zinc-950/90">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/icon.png" alt="" className="h-8 w-8 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">Local AI Studio</div>
              <div className="text-[10px] font-medium text-emerald-400">Local setup guide</div>
            </div>
          </div>
          <a href="/" className="shrink-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 transition hover:bg-zinc-800">
            Open chat
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-9 px-4 py-8 sm:py-12">
        <section className="text-center">
          <div className="mb-4 inline-flex rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-400">
            Run locally after setup
          </div>
          <h1 className="mb-3 text-2xl font-bold tracking-tight text-white sm:text-3xl md:text-4xl">Set up Local AI Studio</h1>
          <p className="mx-auto max-w-2xl text-sm text-zinc-400 md:text-base">
            Install the app and a model once. After that, chat on this computer or connect a phone over local Wi-Fi without public internet.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold text-white">Prepare the host</h2>
          {STEPS.map((step) => (
            <article key={step.number} className="rounded-2xl border border-zinc-800/90 bg-zinc-900/80 p-4 sm:p-5">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-emerald-500/40 bg-emerald-600/20 text-sm font-bold text-emerald-300">{step.number}</div>
                <div className="min-w-0 flex-1">
                  <h3 className="mb-1 text-sm font-semibold text-white sm:text-base">{step.title}</h3>
                  <p className="mb-3 text-xs text-zinc-400 sm:text-sm">{step.description}</p>
                  <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2">
                    <code className="flex-1 overflow-x-auto whitespace-pre text-xs text-emerald-400">{step.command}</code>
                    <button type="button" onClick={() => void copy(step.command, `step-${step.number}`)} className="shrink-0 rounded-lg bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300 transition hover:bg-zinc-700">
                      {copied === `step-${step.number}` ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  {step.link && <a href={step.link.href} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500">{step.link.label}</a>}
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/80 p-4 sm:p-5">
          <h2 className="mb-1 text-lg font-bold text-white">Start the app</h2>
          <p className="mb-3 text-xs text-zinc-400">After installing project dependencies, run this in the project folder. This starts the server that serves this visual guide; keep the terminal open.</p>
          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2">
            <code className="flex-1 text-xs text-emerald-400">npm run dev</code>
            <button type="button" onClick={() => void copy('npm run dev', 'run')} className="shrink-0 rounded-lg bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300 transition hover:bg-zinc-700">{copied === 'run' ? 'Copied' : 'Copy'}</button>
          </div>
          <p className="mt-3 text-xs text-zinc-500">The dev/start scripts listen on all host interfaces for phone access. Keep the server on a trusted network; the app has no sign-in.</p>
        </section>

        <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/80 p-4 sm:p-5">
          <h2 className="mb-1 text-lg font-bold text-white">Choose and download a model</h2>
          <p className="mb-4 text-xs text-zinc-400">These are examples, not guaranteed hardware matches. Model size, quantization, context, and other apps all affect memory use. Start small.</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {MODEL_OPTIONS.map((option) => (
              <button key={option.ram} type="button" onClick={() => setSelectedRam(option.ram)} aria-pressed={selectedRam === option.ram} className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${selectedRam === option.ram ? 'border-emerald-500/50 bg-emerald-600/20 text-emerald-300' : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'}`}>
                {option.ram} RAM
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="mb-2 text-sm font-semibold text-white">{model.name}</div>
            <p className="mb-3 text-xs text-zinc-400">{model.note}</p>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2">
              <code className="flex-1 overflow-x-auto text-xs text-emerald-400">{model.command}</code>
              <button type="button" onClick={() => void copy(model.command, 'model')} className="shrink-0 rounded-lg bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300 transition hover:bg-zinc-700">{copied === 'model' ? 'Copied' : 'Copy'}</button>
            </div>
          </div>
          <p className="mt-3 text-xs text-zinc-500">Run the pull command in another terminal and leave the app server running. Downloads need internet once, unless the model is already available locally. For document upload and search, also run <code className="text-zinc-300">ollama pull nomic-embed-text</code>.</p>
          <a href="/" className="mt-3 inline-block rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500">Open chat after the model is ready</a>
        </section>

        <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/80 p-4 sm:p-5">
          <h2 className="mb-1 text-lg font-bold text-white">Connect your phone</h2>
          <p className="mb-3 text-xs text-zinc-400">Connect both devices to the same Wi-Fi or connect the phone to the host's hotspot. No internet connection or mobile data is needed once the app and models are installed.</p>
          <ol className="list-inside list-decimal space-y-1.5 text-xs text-zinc-300">
            <li>Open <strong>Phone</strong> in the app on the host.</li>
            <li>Scan the QR code or open the shown host URL in your phone browser.</li>
            <li>If needed, enter the host computer's Wi-Fi/hotspot IPv4 address with port <code>3000</code>.</li>
          </ol>
          <p className="mt-3 text-xs text-zinc-500">Do not use `localhost` on the phone. Allow port 3000 on the host's private firewall if needed, and do not add a public router port-forward.</p>
          <p className="mt-3 text-xs text-zinc-500">For Docker, edit the QR link if it shows a container address. Use the host computer's address instead.</p>
          <a href="/" className="mt-4 inline-block rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 transition hover:bg-zinc-800">Go to phone connection button</a>
        </section>

        <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/80 p-4 sm:p-5">
          <h2 className="mb-3 text-lg font-bold text-white">Keep your chats</h2>
          <p className="text-xs text-zinc-400">Chats, memories, and skills are saved in <code className="text-zinc-300">data/</code>; uploaded images are in <code className="text-zinc-300">data/uploads/</code>. Back up that folder. Chats have no automatic expiry, but need free disk space. Long conversations remain in saved history even when older messages no longer fit the model's active context.</p>
        </section>

        <footer className="pb-5 text-center text-xs text-zinc-500">
          Follow the <a href="/" className="text-emerald-400 underline">steps in the app</a> when you are ready to chat.
        </footer>
      </main>
    </div>
  );
}
