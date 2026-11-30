import React from 'react';

export default function UploadAudioButton({ onFile, disabled }) {
  return (
    <label className="group relative overflow-hidden rounded-xl border border-slate-700/40 bg-gradient-to-r from-slate-800/50 to-slate-900/50 px-4 py-3 text-sm font-semibold text-slate-100 transition-all duration-300 hover:border-slate-600/50 hover:bg-slate-800/60 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none overflow-hidden">
      <div className="flex items-center justify-center gap-2">
        <span>📁 Upload Audio</span>
      </div>
      <input
        type="file"
        accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/m4a"
        className="hidden"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            onFile(file);
          }
          event.target.value = '';
        }}
      />
    </label>
  );
}
