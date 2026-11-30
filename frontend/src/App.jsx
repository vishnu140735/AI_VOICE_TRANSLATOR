import React from 'react';
import { useTranslator } from './context/TranslatorContext';
import ConnectionCard from './components/cards/ConnectionCard';
import ResultsCard from './components/cards/ResultsCard';

export default function App() {
  const {
    loading,
    error,
    targetLanguage,
    setTargetLanguage,
    detectedLanguage,
    transcript,
    translatedText,
    translatedAudioSrc,
    uploadAudioFile,
    connectionStatus,
    isRecording,
    startRecording,
    stopRecording
  } = useTranslator();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/50 bg-gradient-to-b from-slate-900/80 to-transparent backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></span>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                Live Voice Translator
              </p>
            </div>
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
                Real-time Voice <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Translation</span>
              </h1>
              <p className="max-w-2xl text-lg text-slate-400">
                Record or upload audio instantly. Get transcript, translation, and synthesized speech in real-time.
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ConnectionCard
            connectionStatus={connectionStatus}
            targetLanguage={targetLanguage}
            setTargetLanguage={setTargetLanguage}
            isRecording={isRecording}
            loading={loading}
            onStartRecording={startRecording}
            onStopRecording={stopRecording}
            onUpload={uploadAudioFile}
          />

          <ResultsCard
            detectedLanguage={detectedLanguage}
            transcript={transcript}
            translatedText={translatedText}
            translatedAudioSrc={translatedAudioSrc}
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-6 space-y-2 rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-500/10 to-pink-500/10 px-5 py-4 text-rose-200 backdrop-blur-sm">
            <p className="font-semibold">⚠️ Error</p>
            <p className="text-sm">{error}</p>
          </div>
        )}
      </main>
    </div>
  );
}
