from __future__ import annotations

import functools
import io
import logging

from gtts import gTTS

logger = logging.getLogger(__name__)


@functools.lru_cache(maxsize=256)
def _synthesize_cached(text: str, lang: str) -> bytes:
    tts = gTTS(text=text, lang=lang, slow=False)
    audio_buffer = io.BytesIO()
    tts.write_to_fp(audio_buffer)
    return audio_buffer.getvalue()


def synthesize(text: str, lang: str) -> bytes:
    """Synthesize *text* to speech in *lang* using Google TTS with LRU caching.

    Args:
        text: Text to convert to audio.
        lang: BCP-47 language code (must be supported by gTTS).

    Returns:
        MP3 audio as bytes, or ``b""`` if synthesis fails or text is empty.
    """
    if not text or not text.strip():
        return b""

    clean_text = text.strip()
    clean_lang = lang.strip().lower()

    try:
        audio_bytes = _synthesize_cached(clean_text, clean_lang)
        logger.debug("Synthesized %d bytes of audio for lang=%s", len(audio_bytes), clean_lang)
        return audio_bytes
    except Exception:
        logger.warning("TTS synthesis failed for lang=%s.", clean_lang, exc_info=True)
        return b""
