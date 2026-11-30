import React from 'react';
import LanguageSelector from '../LanguageSelector';
import StatusIndicator from '../StatusIndicator';
import UploadAudioButton from '../UploadAudioButton';

const STAGE_LABELS = {
  transcribing: { title: 'Transcribing speech…', subtitle: 'Detecting language and converting audio to text' },
  translating: { title: 'Translating text…', subtitle: 'Converting transcript into target language' },
  synthesizing: { title: 'Synthesizing speech…', subtitle: 'Generating translated audio playback' }
};

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function ConnectionCard({
  connectionStatus,
  targetLanguage,
  setTargetLanguage,
  isRecording,
  recordingSeconds = 0,
  maxRecordingSeconds = 30,
  loading,
  stage = 'idle',
  onStartRecording,
  onStopRecording,
  onUpload
}) {
  const isBusy = loading;
  const stageInfo = STAGE_LABELS[stage] || {
    title: 'Processing audio…',
    subtitle: 'Generating transcript, translation, and speech synthesis'
  };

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
              {isRecording ? (
                <>
                  <span className="animate-pulse">●</span>
                  <span>
                    Stop &amp; Send ({formatTimer(recordingSeconds)} / {formatTimer(maxRecordingSeconds)})
                  </span>
                </>
              ) : (
                <>
                  <span>◯</span>
                  <span>Start Recording</span>
                </>
              )}
            </span>
          </button>

          <UploadAudioButton onFile={onUpload} disabled={isBusy || isRecording} />
        </div>

        {/* Status Messages */}
        {loading && (
          <div className="animate-in space-y-2 rounded-xl border border-blue-500/30 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 px-4 py-3 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></div>
              <p className="text-sm font-medium text-blue-200">{stageInfo.title}</p>
            </div>
            <p className="text-xs text-blue-300/80">{stageInfo.subtitle}</p>
          </div>
        )}

        {/* Info Box */}
        <div className="rounded-xl border border-slate-700/30 bg-slate-800/30 px-4 py-3 backdrop-blur-sm">
          <p className="text-xs text-slate-400">
            💡 Clips auto-stop at {maxRecordingSeconds}s for fast processing. You can also upload MP3, WAV, or M4A files.
          </p>
        </div>
      </div>
    </section>
  );
}
