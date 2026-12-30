'use client';

import { useState } from 'react';
import Icon from './Icon';
import { copyText, downloadBlob } from '@/lib/export';

const LANG_EXT_MAP: Record<string, string> = {
  typescript: 'ts', ts: 'ts', tsx: 'tsx', javascript: 'js', js: 'js', jsx: 'jsx',
  dart: 'dart', kotlin: 'kt', kt: 'kt', python: 'py', py: 'py', rust: 'rs', rs: 'rs',
  json: 'json', html: 'html', css: 'css', sql: 'sql', bash: 'sh', powershell: 'ps1', markdown: 'md', md: 'md',
};

export default function CodeBlock({ children, className }: { children?: React.ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children || '').replace(/\n$/, '');
  const isInline = !className && !codeText.includes('\n');
  if (isInline) return <code className="bg-zinc-800/90 px-1.5 py-0.5 rounded-md text-emerald-300 text-xs font-mono break-words">{children}</code>;

  const lang = (className?.replace('language-', '') || 'txt').toLowerCase();
  const ext = LANG_EXT_MAP[lang] || 'txt';
  const copyCode = async () => {
    if (await copyText(codeText)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return <div className="relative my-3.5 rounded-xl overflow-hidden border border-zinc-800 bg-[#0a0a0d] shadow-lg">
    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-zinc-900/90 border-b border-zinc-800 text-xs text-zinc-400">
      <span className="font-mono uppercase tracking-wider text-[10px] sm:text-[11px] text-zinc-300 shrink-0">{lang}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        <button type="button" onClick={() => downloadBlob(codeText, `generated_${Date.now()}.${ext}`, 'text/plain;charset=utf-8')} className="px-2 sm:px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-200 transition text-[10px] sm:text-[11px] font-medium"><span className="inline-flex items-center gap-1"><Icon name="download" className="h-3.5 w-3.5" /> .{ext}</span></button>
        <button type="button" onClick={copyCode} className="px-2 sm:px-2.5 py-1 rounded-md bg-emerald-600/20 hover:bg-emerald-600/30 active:bg-emerald-600/40 border border-emerald-500/30 text-emerald-300 transition text-[10px] sm:text-[11px] font-medium"><span className="inline-flex items-center gap-1"><Icon name="copy" className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}</span></button>
      </div>
    </div>
    <pre className="p-3 sm:p-4 overflow-x-auto text-[11px] sm:text-xs leading-relaxed text-zinc-100 font-mono"><code>{codeText}</code></pre>
  </div>;
}
