import React, { useEffect, useState } from 'react';

function formatDuration(seconds) {
  if (!seconds || Number.isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function AudioPlayer({ src }) {
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setDuration(0);
  }, [src]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider">
        <span>⏱️ Duration</span>
        <span className="text-blue-400">{formatDuration(duration)}</span>
      </div>
      <audio
        key={src || 'empty-audio'}
        src={src || undefined}
        controls
        autoPlay
        className="w-full rounded-xl border border-slate-700/40 bg-slate-800/30 p-2 accent-blue-500 transition-all duration-300 hover:border-slate-600/50"
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
      />
    </div>
  );
}
