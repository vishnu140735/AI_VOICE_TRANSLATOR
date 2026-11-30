import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAudioRecorder } from '../services/audioRecorder';
import { CONNECTION_STATUS, WebSocketManager } from '../services/websocketManager';
import { createTargetLanguageConfig, normalizeTranslationPayload } from '../services/translationService';
import { createAudioUrlManager } from '../services/ttsService';

const TranslatorContext = createContext(null);

export function TranslatorProvider({ children }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('hi');
  const [detectedLanguage, setDetectedLanguage] = useState('');
  const [transcript, setTranscript] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [translatedAudioSrc, setTranslatedAudioSrc] = useState('');
  const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.CONNECTING);

  const wsManagerRef = useRef(null);
  const audioUrlManagerRef = useRef(null);

  if (!audioUrlManagerRef.current) {
    audioUrlManagerRef.current = createAudioUrlManager();
  }

  const cleanupAudioUrl = useCallback(() => {
    audioUrlManagerRef.current?.clear();
  }, []);

  const onJsonMessage = useCallback(
    (payload) => {
      const normalized = normalizeTranslationPayload(payload);

      if (normalized.detectedLanguage) setDetectedLanguage(normalized.detectedLanguage);
      if (normalized.originalTranscript) setTranscript(normalized.originalTranscript);
      if (normalized.translatedText) setTranslatedText(normalized.translatedText);

      if (payload.error) {
        setError(payload.message || 'Audio processing failed. Please try again.');
        setLoading(false);
        return;
      }

      if (payload.type === 'transcription') {
        return;
      }

      if (normalized.translatedAudioUrl) {
        const audioSrc = audioUrlManagerRef.current?.setFromPayload(normalized.translatedAudioUrl) || '';
        setTranslatedAudioSrc(audioSrc);
      } else {
        setTranslatedAudioSrc('');
      }

      setLoading(false);
      setError('');
    },
    [cleanupAudioUrl]
  );

  const onBinaryMessage = useCallback(
    (binaryData) => {
      if (!(binaryData instanceof ArrayBuffer)) return;

      const audioSrc = audioUrlManagerRef.current?.setFromBinary(binaryData) || '';
      setTranslatedAudioSrc(audioSrc);
      setLoading(false);
      setError('');
    },
    []
  );

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const configuredUrl = import.meta.env.VITE_WS_URL;
    const sameOriginProxyUrl = `${protocol}//${window.location.host}/ws`;
    const directBackendUrl = `${protocol}//localhost:8000/ws`;
    const wsUrls = [configuredUrl, sameOriginProxyUrl, directBackendUrl].filter(
      (url, index, list) => Boolean(url) && list.indexOf(url) === index
    );

    const manager = new WebSocketManager({
      urls: wsUrls,
      onStatusChange: setConnectionStatus,
      onJsonMessage,
      onBinaryMessage
    });

    wsManagerRef.current = manager;
    manager.init();

    return () => {
      manager.destroy();
      wsManagerRef.current = null;
      cleanupAudioUrl();
    };
  }, [cleanupAudioUrl, onBinaryMessage, onJsonMessage]);

  useEffect(() => {
    if (!wsManagerRef.current) return;
    wsManagerRef.current.sendJson(createTargetLanguageConfig(targetLanguage));
  }, [targetLanguage]);

  const sendAudioBuffer = useCallback(
    async (buffer) => {
      if (!buffer) return;

      setLoading(true);
      setError('');
      setTranscript('');
      setTranslatedText('');
      setDetectedLanguage('');
      cleanupAudioUrl();
      setTranslatedAudioSrc('');

      const manager = wsManagerRef.current;
      if (!manager) {
        setError('Connection unavailable. Retrying automatically.');
        return;
      }

      manager.sendJson(createTargetLanguageConfig(targetLanguage));
      const sent = manager.sendBinary(buffer);

      if (!sent && manager.getQueueLength() > 0) {
        setError('');
      }
    },
    [cleanupAudioUrl, targetLanguage]
  );

  const uploadAudioFile = useCallback(
    async (file) => {
      const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/m4a'];
      if (!file || !allowedTypes.includes(file.type)) {
        setError('Upload only mp3, wav, or m4a audio files.');
        return;
      }

      const buffer = await file.arrayBuffer();
      await sendAudioBuffer(buffer);
    },
    [sendAudioBuffer]
  );

  const recorder = useAudioRecorder(sendAudioBuffer);

  const value = useMemo(
    () => ({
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
      ...recorder
    }),
    [
      connectionStatus,
      detectedLanguage,
      error,
      loading,
      recorder,
      targetLanguage,
      transcript,
      translatedAudioSrc,
      translatedText,
      uploadAudioFile
    ]
  );

  return <TranslatorContext.Provider value={value}>{children}</TranslatorContext.Provider>;
}

export function useTranslator() {
  const context = useContext(TranslatorContext);
  if (!context) {
    throw new Error('useTranslator must be used inside TranslatorProvider');
  }
  return context;
}
