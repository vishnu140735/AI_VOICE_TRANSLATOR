import React, { useEffect, useRef, useState } from 'react';
import AudioPlayer from '../AudioPlayer';

function ValueBlock({ label, value, mutedFallback }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors in unsupported contexts
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</label>
        {value && (
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg border border-slate-700/50 bg-slate-800/60 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            {copied ? '✓ Copied' : 'Copy'}
          </button>
        )}
      </div>
      <div className="group relative min-h-24 rounded-xl border border-slate-700/40 bg-gradient-to-br from-slate-800/40 to-slate-900/40 p-4 text-sm text-slate-100 backdrop-blur-sm transition-all duration-300 hover:border-slate-600/50 hover:bg-slate-800/50">
        {value ? (
          <p className="leading-relaxed select-text">{value}</p>
        ) : (
          <span className="text-slate-500 italic">{mutedFallback}</span>
        )}
      </div>
    </div>
  );
}

export default function ResultsCard({
  detectedLanguage,
  transcript,
  translatedText,
  translatedAudioSrc,
  processingTime,
  stage = 'idle',
  onClear
}) {
  const cardRef = useRef(null);

  useEffect(() => {
    if (translatedText || translatedAudioSrc) {
      cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [translatedAudioSrc, translatedText]);

  const hasContent = Boolean(transcript || translatedText || translatedAudioSrc || detectedLanguage);

  return (
    <section ref={cardRef} className="glass-card p-8">
      <div className="mb-8 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white">Results</h2>
            <p className="text-sm text-slate-400">Transcript, translation, and audio playback</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {detectedLanguage && (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                <span className="text-xs font-semibold text-emerald-300">
                  Detected: <span className="font-bold text-emerald-200">{detectedLanguage}</span>
                </span>
              </div>
            )}

            {processingTime != null && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-300">
                <span>⚡</span>
                <span>{processingTime.toFixed(2)}s</span>
              </div>
            )}

            {hasContent && onClear && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-full border border-slate-700/50 bg-slate-800/50 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <ValueBlock
          label="📝 Original Transcript"
          value={transcript}
          mutedFallback="Start recording or upload audio to see the transcript"
        />

        <ValueBlock
          label="🌐 Translated Text"
          value={translatedText}
          mutedFallback="Translation will appear here automatically"
        />

        {translatedAudioSrc ? (
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              🔊 Translated Audio
            </label>
            <AudioPlayer src={translatedAudioSrc} />
          </div>
        ) : stage === 'synthesizing' ? (
          <div className="flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-xs font-medium text-blue-200">
            <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></span>
            <span>Generating translated speech…</span>
          </div>
        ) : (
          !translatedText && (
            <div className="rounded-xl border border-slate-700/30 bg-slate-800/30 px-4 py-4 text-center backdrop-blur-sm">
              <p className="text-sm text-slate-400">Audio will be processed and results will appear here</p>
            </div>
          )
        )}
      </div>
    </section>
  );
}
