from __future__ import annotations

import io
import logging

from gtts import gTTS

logger = logging.getLogger(__name__)


def synthesize(text: str, lang: str) -> bytes:
    """Synthesize *text* to speech in *lang* using Google TTS.

    Args:
        text: Text to convert to audio.
        lang: BCP-47 language code (must be supported by gTTS).

    Returns:
        MP3 audio as bytes, or ``b""`` if synthesis fails or text is empty.
    """
    if not text or not text.strip():
        return b""

    try:
        tts = gTTS(text=text, lang=lang, slow=False)
        audio_buffer = io.BytesIO()
        tts.write_to_fp(audio_buffer)
        audio_bytes = audio_buffer.getvalue()
        logger.debug("Synthesized %d bytes of audio for lang=%s", len(audio_bytes), lang)
        return audio_bytes
    except Exception:
        logger.warning("TTS synthesis failed for lang=%s.", lang, exc_info=True)
        return b""
