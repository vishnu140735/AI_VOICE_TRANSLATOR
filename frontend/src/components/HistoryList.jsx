import React from 'react';
import { TARGET_LANGUAGES } from '../constants';

function getLanguageName(code) {
  return TARGET_LANGUAGES.find((l) => l.code === code)?.name || code;
}

export default function HistoryList({ history, onSelect, onClear }) {
  if (!history || history.length === 0) return null;

  return (
    <section className="glass-card mt-6 p-6 sm:p-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Recent Translations</h2>
          <p className="text-xs text-slate-400">Click any item to restore it into Results</p>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg border border-slate-700/50 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
        >
          Clear History
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {history.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className="rounded-xl border border-slate-700/40 bg-slate-900/50 p-4 text-left transition hover:border-blue-500/40 hover:bg-slate-800/60"
          >
            <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-blue-300">
                {item.detectedLanguage || 'auto'} → {getLanguageName(item.targetLanguage)}
              </span>
              {item.processingTime != null && <span>⚡ {item.processingTime.toFixed(2)}s</span>}
            </div>
            <p className="truncate text-xs text-slate-400">{item.transcript}</p>
            <p className="mt-1 truncate text-sm font-medium text-slate-100">{item.translatedText}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
