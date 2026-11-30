import React from 'react';
import LanguageSelector from '../LanguageSelector';
import StatusIndicator from '../StatusIndicator';
import UploadAudioButton from '../UploadAudioButton';

export default function ConnectionCard({
  connectionStatus,
  targetLanguage,
  setTargetLanguage,
  isRecording,
  loading,
  onStartRecording,
  onStopRecording,
  onUpload
}) {
  const isBusy = loading;

  return (
    <section className="glass-card p-8">
      <div className="mb-8 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white">Control Panel</h2>
            <p className="text-sm text-slate-400">Choose language and record or upload audio</p>
          </div>
          <StatusIndicator status={connectionStatus} />
        </div>
      </div>

      <div className="space-y-6">
        {/* Language Selector */}
        <LanguageSelector value={targetLanguage} onChange={setTargetLanguage} disabled={isBusy} />

        {/* Recording and Upload Buttons */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={isRecording ? onStopRecording : onStartRecording}
            disabled={isBusy}
            className={`group relative overflow-hidden rounded-xl px-6 py-3 font-semibold text-white transition-all duration-300 ${
              isRecording
                ? 'bg-gradient-to-r from-rose-500 to-pink-500 hover:shadow-lg hover:shadow-rose-500/50 hover:-translate-y-0.5'
                : 'bg-gradient-to-r from-blue-500 to-cyan-400 hover:shadow-lg hover:shadow-blue-500/50 hover:-translate-y-0.5'
            } disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0`}
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              <span className={isRecording ? '●' : '◯'}>
                {isRecording && <span className="animate-pulse">●</span>}
              </span>
              {isRecording ? 'Stop & Send' : 'Start Recording'}
            </span>
          </button>

          <UploadAudioButton onFile={onUpload} disabled={isBusy} />
        </div>

        {/* Status Messages */}
        {loading && (
          <div className="animate-in space-y-2 rounded-xl border border-blue-500/30 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 px-4 py-3 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></div>
              <p className="text-sm font-medium text-blue-200">Processing audio…</p>
            </div>
            <p className="text-xs text-blue-300/80">Generating transcript, translation, and speech synthesis</p>
          </div>
        )}

        {/* Info Box */}
        <div className="rounded-xl border border-slate-700/30 bg-slate-800/30 px-4 py-3 backdrop-blur-sm">
          <p className="text-xs text-slate-400">
            💡 You can record multiple times or upload different audio files. Results will update in real-time.
          </p>
        </div>
      </div>
    </section>
  );
}
