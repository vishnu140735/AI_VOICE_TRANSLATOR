import React from 'react';
import { TARGET_LANGUAGES } from '../constants';

export default function LanguageSelector({ value, onChange, disabled }) {
  return (
    <div className="space-y-3">
      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">🌍 Target Language</label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="w-full rounded-xl border border-slate-700/40 bg-gradient-to-br from-slate-800/50 to-slate-900/50 px-4 py-3 text-sm font-medium text-slate-100 outline-none transition-all duration-300 hover:border-slate-600/50 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-slate-700/40"
      >
        {TARGET_LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.name}
          </option>
        ))}
      </select>
    </div>
  );
}
