function isHttpAudioUrl(value) {
  return value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:audio');
}

export function toAudioSource(translatedAudioValue) {
  if (!translatedAudioValue) return '';
  if (isHttpAudioUrl(translatedAudioValue)) return translatedAudioValue;
  return `data:audio/mpeg;base64,${translatedAudioValue}`;
}

export function createAudioUrlManager() {
  let activeObjectUrl = '';

  const clear = () => {
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = '';
    }
  };

  const setFromBinary = (binaryBuffer) => {
    clear();
    activeObjectUrl = URL.createObjectURL(new Blob([binaryBuffer], { type: 'audio/mpeg' }));
    return activeObjectUrl;
  };

  const setFromPayload = (translatedAudioValue) => {
    clear();
    return toAudioSource(translatedAudioValue);
  };

  return {
    clear,
    setFromBinary,
    setFromPayload
  };
}
