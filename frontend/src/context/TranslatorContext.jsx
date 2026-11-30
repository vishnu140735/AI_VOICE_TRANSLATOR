import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAudioRecorder } from '../services/audioRecorder';
import { CONNECTION_STATUS, WebSocketManager } from '../services/websocketManager';
import { createTargetLanguageConfig, normalizeTranslationPayload } from '../services/translationService';
import { createAudioUrlManager } from '../services/ttsService';

const TranslatorContext = createContext(null);
const HISTORY_STORAGE_KEY = 'vt_history_v1';
const MAX_HISTORY_ITEMS = 10;

function loadStoredHistory() {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function TranslatorProvider({ children }) {
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('idle'); // 'idle' | 'transcribing' | 'translating' | 'synthesizing'
  const [error, setError] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('hi');
  const [detectedLanguage, setDetectedLanguage] = useState('');
  const [transcript, setTranscript] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [translatedAudioSrc, setTranslatedAudioSrc] = useState('');
  const [processingTime, setProcessingTime] = useState(null);
  const [history, setHistory] = useState(loadStoredHistory);
  const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.CONNECTING);

  const wsManagerRef = useRef(null);
  const audioUrlManagerRef = useRef(null);

  if (!audioUrlManagerRef.current) {
    audioUrlManagerRef.current = createAudioUrlManager();
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const cleanupAudioUrl = useCallback(() => {
    audioUrlManagerRef.current?.clear();
  }, []);

  const clearResults = useCallback(() => {
    setError('');
    setTranscript('');
    setTranslatedText('');
    setDetectedLanguage('');
    setProcessingTime(null);
    cleanupAudioUrl();
    setTranslatedAudioSrc('');
  }, [cleanupAudioUrl]);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const loadHistoryItem = useCallback(
    (item) => {
      if (!item) return;
      setError('');
      setDetectedLanguage(item.detectedLanguage || '');
      setTranscript(item.transcript || '');
      setTranslatedText(item.translatedText || '');
      setProcessingTime(item.processingTime ?? null);
      cleanupAudioUrl();
      setTranslatedAudioSrc('');
      if (item.targetLanguage) {
        setTargetLanguage(item.targetLanguage);
      }
    },
    [cleanupAudioUrl]
  );

  const onJsonMessage = useCallback(
    (payload) => {
      const normalized = normalizeTranslationPayload(payload);

      if (normalized.detectedLanguage) setDetectedLanguage(normalized.detectedLanguage);
      if (normalized.originalTranscript) setTranscript(normalized.originalTranscript);
      if (normalized.translatedText) setTranslatedText(normalized.translatedText);

      if (payload.error) {
        setError(payload.message || 'Audio processing failed. Please try again.');
        setLoading(false);
        setStage('idle');
        return;
      }

      if (payload.type === 'transcription') {
        setStage('translating');
        return;
      }

      if (payload.type === 'translation_text') {
        setStage('synthesizing');
        return;
      }

      if (normalized.translatedAudioUrl) {
        const audioSrc = audioUrlManagerRef.current?.setFromPayload(normalized.translatedAudioUrl) || '';
        setTranslatedAudioSrc(audioSrc);
      } else {
        setTranslatedAudioSrc('');
      }

      if (typeof payload.processing_time === 'number') {
        setProcessingTime(payload.processing_time);
      }

      if (normalized.originalTranscript && normalized.translatedText) {
        setHistory((prev) => {
          const entry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            detectedLanguage: normalized.detectedLanguage || 'auto',
            targetLanguage: payload.target_language || targetLanguage,
            transcript: normalized.originalTranscript,
            translatedText: normalized.translatedText,
            processingTime: typeof payload.processing_time === 'number' ? payload.processing_time : null,
            createdAt: Date.now()
          };
          return [entry, ...prev].slice(0, MAX_HISTORY_ITEMS);
        });
      }

      setLoading(false);
      setStage('idle');
      setError('');
    },
    [targetLanguage]
  );

  const onBinaryMessage = useCallback((binaryData) => {
    if (!(binaryData instanceof ArrayBuffer)) return;

    const audioSrc = audioUrlManagerRef.current?.setFromBinary(binaryData) || '';
    setTranslatedAudioSrc(audioSrc);
    setLoading(false);
    setStage('idle');
    setError('');
  }, []);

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
      setStage('transcribing');
      setError('');
      setTranscript('');
      setTranslatedText('');
      setDetectedLanguage('');
      setProcessingTime(null);
      cleanupAudioUrl();
      setTranslatedAudioSrc('');

      const manager = wsManagerRef.current;
      if (!manager) {
        setError('Connection unavailable. Retrying automatically.');
        setLoading(false);
        setStage('idle');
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

  const recorder = useAudioRecorder(sendAudioBuffer, setError);

  const value = useMemo(
    () => ({
      loading,
      stage,
      error,
      targetLanguage,
      setTargetLanguage,
      detectedLanguage,
      transcript,
      translatedText,
      translatedAudioSrc,
      processingTime,
      history,
      clearResults,
      clearHistory,
      loadHistoryItem,
      uploadAudioFile,
      connectionStatus,
      ...recorder
    }),
    [
      clearHistory,
      clearResults,
      connectionStatus,
      detectedLanguage,
      error,
      history,
      loadHistoryItem,
      loading,
      processingTime,
      recorder,
      stage,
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
