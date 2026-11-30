from __future__ import annotations

import logging
import os
import struct
import tempfile

from faster_whisper import WhisperModel

from app.core.config import MODEL_SIZE

logger = logging.getLogger(__name__)

# Map MODEL_SIZE to faster-whisper model names (tiny/base for CPU performance)
MODEL_NAME: str = "tiny" if MODEL_SIZE == "tiny" else "base"

logger.info("Loading Whisper model '%s' on CPU with int8 compute type.", MODEL_NAME)
model = WhisperModel(MODEL_NAME, device="cpu", compute_type="int8")


def _warmup() -> None:
    """Run one short transcribe so the first real request is faster."""
    sample_rate = 16000
    num_samples = 1600
    data = struct.pack("<" + "h" * num_samples, *([0] * num_samples))
    wav_header = (
        b"RIFF"
        + struct.pack("<I", 36 + len(data))
        + b"WAVE"
        + b"fmt "
        + struct.pack("<IHHIIHH", 16, 1, 1, sample_rate, sample_rate * 2, 2, 16)
        + b"data"
        + struct.pack("<I", len(data))
    )
    with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as f:
        f.write(wav_header + data)
        path = f.name
    try:
        list(model.transcribe(path, beam_size=1))
        logger.info("Whisper warmup complete.")
    except Exception:
        logger.warning("Whisper warmup failed — first real request may be slower.", exc_info=True)
    finally:
        try:
            os.remove(path)
        except OSError:
            pass


_warmup()


def transcribe(audio_bytes: bytes) -> tuple[str, str]:
    """Transcribe audio bytes to text using Whisper.

    Args:
        audio_bytes: Raw audio payload (webm, wav, mp3, …).

    Returns:
        A (transcript, detected_language_code) tuple.

    Raises:
        RuntimeError: If the temporary file cannot be written or Whisper fails.
    """
    if not audio_bytes:
        return "", "unknown"

    suffix = ".webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp:
        temp.write(audio_bytes)
        temp_path = temp.name

    try:
        # beam_size=1 + vad_filter=True: skips silence for much faster CPU transcription
        segments, info = model.transcribe(
            temp_path,
            beam_size=1,
            language=None,
            vad_filter=True,
            condition_on_previous_text=False,
        )
        text = " ".join(seg.text for seg in segments).strip()
        detected_lang = info.language or "unknown"
        logger.debug("Transcribed %d chars; detected language: %s", len(text), detected_lang)
        return text, detected_lang
    finally:
        try:
            os.remove(temp_path)
        except OSError:
            logger.debug("Could not remove temp audio file: %s", temp_path)

