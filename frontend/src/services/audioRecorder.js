import { useCallback, useEffect, useRef, useState } from 'react';

export function useAudioRecorder(onAudioReady) {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

  const cleanupStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (isRecording) return;

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;

    const recorderOptions = MediaRecorder.isTypeSupported('audio/webm')
      ? { mimeType: 'audio/webm' }
      : undefined;

    const recorder = new MediaRecorder(stream, recorderOptions);
    mediaRecorderRef.current = recorder;
    chunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
      chunksRef.current = [];

      const buffer = await blob.arrayBuffer();
      await onAudioReady(buffer);

      cleanupStream();
      setIsRecording(false);
    };

    recorder.start();
    setIsRecording(true);
  }, [cleanupStream, isRecording, onAudioReady]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  }, []);

  useEffect(() => {
    return () => {
      stopRecording();
      cleanupStream();
    };
  }, [cleanupStream, stopRecording]);

  return {
    isRecording,
    startRecording,
    stopRecording
  };
}
