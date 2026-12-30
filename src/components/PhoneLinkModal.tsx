'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';

type NetAddr = { name: string; ip: string; url: string };

export function PhoneLinkButton() {
  const [open, setOpen] = useState(false);
  const [primaryUrl, setPrimaryUrl] = useState('');
  const [addresses, setAddresses] = useState<NetAddr[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch('/api/network')
      .then((r) => r.json())
      .then((data) => {
        const url = data.primaryUrl || window.location.origin;
        setPrimaryUrl(url);
        setAddresses(data.addresses || []);
        QRCode.toDataURL(url, {
          width: 220,
          margin: 2,
          color: { dark: '#10b981', light: '#09090b' },
        }).then(setQrDataUrl);
      })
      .catch(() => {});
  }, [open]);

  const selectUrl = (url: string) => {
    setPrimaryUrl(url);
    QRCode.toDataURL(url, {
      width: 220,
      margin: 2,
      color: { dark: '#10b981', light: '#09090b' },
    }).then(setQrDataUrl);
  };

  const editUrl = (url: string) => {
    setPrimaryUrl(url);
    if (!url.trim()) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(url, {
      width: 220,
      margin: 2,
      color: { dark: '#10b981', light: '#09090b' },
    }).then(setQrDataUrl);
  };

  const copyLink = () => {
    if (!primaryUrl) return;
    navigator.clipboard?.writeText(primaryUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const modal = (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-xs z-[100] flex items-center justify-center p-4 overflow-y-auto"
      onClick={() => setOpen(false)}
    >
      <div
        className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-md w-full p-4 sm:p-5 shadow-2xl text-zinc-100 my-auto max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-3 gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white">Connect Your Mobile Phone</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              100% offline over Wi-Fi or Hotspot — zero internet data needed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-zinc-400 hover:text-white p-1 shrink-0"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {qrDataUrl && (
          <div className="flex flex-col items-center justify-center bg-zinc-950 border border-zinc-800 rounded-2xl p-3 sm:p-4 my-3">
            <img
              src={qrDataUrl}
              alt="Scan to open on phone"
              className="w-36 h-36 sm:w-44 sm:h-44 rounded-xl"
            />
            <span className="text-[11px] text-zinc-400 mt-2 text-center">
              Point your phone camera at the QR code to open instantly
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-2 mb-1">
          <input
            value={primaryUrl}
            onChange={(event) => editUrl(event.target.value)}
            placeholder="http://HOST-IP:3000"
            aria-label="Phone access URL"
            className="min-w-0 flex-1 bg-transparent text-xs text-emerald-400 font-mono px-1 focus:outline-none"
          />
          <button
            type="button"
            onClick={copyLink}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition shrink-0"
          >
            {copied ? '✓ Copied' : 'Copy URL'}
          </button>
        </div>
        <p className="text-[10px] text-zinc-500 mb-3 px-1">For Docker, replace a container address with the host computer's Wi-Fi or hotspot IP.</p>

        {addresses.length > 1 && (
          <div className="mb-3">
            <div className="text-[11px] text-zinc-500 mb-1">Detected Network Adapters:</div>
            <div className="flex flex-wrap gap-1.5">
              {addresses.map((a) => (
                <button
                  key={a.url}
                  type="button"
                  onClick={() => selectUrl(a.url)}
                  className={`px-2 py-1 rounded-lg text-[11px] border transition ${
                    primaryUrl === a.url
                      ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {a.name}: {a.ip}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="text-[11px] text-zinc-400 bg-zinc-950/80 border border-zinc-800/80 rounded-xl p-3 space-y-1">
          <div>1. Keep your phone &amp; PC on the same Wi-Fi or Hotspot.</div>
          <div>2. Scan the QR code or open the URL in Chrome/Safari.</div>
          <div>3. Tap <strong>Add to Home Screen</strong> for a native app icon.</div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-9 md:min-h-10 min-w-9 md:min-w-10 px-1.5 md:px-2.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 active:bg-emerald-600/40 border border-emerald-500/30 text-[11px] sm:text-xs font-medium text-emerald-300 transition whitespace-nowrap shrink-0"
        aria-label="Connect Phone over Wi-Fi or Hotspot"
        title="Connect Phone over Wi-Fi or Hotspot"
      >
        <span className="hidden md:inline">📱 Phone</span>
        <span className="md:hidden" aria-hidden="true">📱</span>
      </button>

      {open && typeof document !== 'undefined' && createPortal(modal, document.body)}
    </>
  );
}
