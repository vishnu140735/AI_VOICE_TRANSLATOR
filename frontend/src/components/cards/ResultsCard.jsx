import React, { useEffect, useRef } from 'react';
import AudioPlayer from '../AudioPlayer';

function ValueBlock({ label, value, mutedFallback }) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</label>
      <div className="group relative min-h-24 rounded-xl border border-slate-700/40 bg-gradient-to-br from-slate-800/40 to-slate-900/40 p-4 text-sm text-slate-100 backdrop-blur-sm transition-all duration-300 hover:border-slate-600/50 hover:bg-slate-800/50">
        {value ? (
          <p className="leading-relaxed">{value}</p>
        ) : (
          <span className="text-slate-500 italic">{mutedFallback}</span>
        )}
      </div>
    </div>
  );
}

export default function ResultsCard({ detectedLanguage, transcript, translatedText, translatedAudioSrc }) {
  const cardRef = useRef(null);

  useEffect(() => {
    if (translatedText || translatedAudioSrc) {
      cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [translatedAudioSrc, translatedText]);

  return (
    <section ref={cardRef} className="glass-card p-8">
      <div className="mb-8 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white">Results</h2>
            <p className="text-sm text-slate-400">Transcript, translation, and audio playback</p>
          </div>
          {detectedLanguage && (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
              <span className="text-xs font-semibold text-emerald-300">
                Detected: <span className="font-bold text-emerald-200">{detectedLanguage}</span>
              </span>
            </div>
          )}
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

        {translatedAudioSrc && (
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              🔊 Translated Audio
            </label>
            <AudioPlayer src={translatedAudioSrc} />
          </div>
        )}

        {!translatedAudioSrc && !translatedText && (
          <div className="rounded-xl border border-slate-700/30 bg-slate-800/30 px-4 py-4 text-center backdrop-blur-sm">
            <p className="text-sm text-slate-400">
              Audio will be processed and results will appear here
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
