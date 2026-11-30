export function createTargetLanguageConfig(targetLanguage) {
  return {
    type: 'config',
    target_language: targetLanguage
  };
}

export function normalizeTranslationPayload(rawPayload) {
  return {
    detectedLanguage: rawPayload.detected_language || rawPayload.detectedLanguage || '',
    originalTranscript:
      rawPayload.original_transcript || rawPayload.transcript || rawPayload.original_text || '',
    translatedText: rawPayload.translated_text || rawPayload.translation || '',
    translatedAudioUrl:
      rawPayload.translated_audio_url || rawPayload.translated_audio || rawPayload.audio_url || ''
  };
}
