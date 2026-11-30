from __future__ import annotations

import asyncio
import base64
import json
import logging
import time

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.config import DEFAULT_TARGET_LANGUAGE
from app.managers.connection_manager import ConnectionManager
from app.services.stt_service import transcribe
from app.services.translation_service import translate
from app.services.tts_service import synthesize

logger = logging.getLogger(__name__)

router = APIRouter()
manager = ConnectionManager()

# Per-connection target language. Keyed by websocket id() since WebSocket
# objects are not hashable across all Python/Starlette versions.
_connection_target_lang: dict[int, str] = {}

_SUPPORTED_LANGS: frozenset[str] = frozenset(
    {"hi", "es", "fr", "de", "ja", "ko", "zh-cn", "ar", "pt", "ru", "en"}
)

# Simple guardrail: ~2 MB of audio per request (tune as needed).
MAX_AUDIO_BYTES: int = 2 * 1024 * 1024


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await manager.connect(websocket)
    conn_id = id(websocket)
    _connection_target_lang[conn_id] = DEFAULT_TARGET_LANGUAGE

    try:
        while True:
            msg = await websocket.receive()

            # ------------------------------------------------------------------
            # Handle JSON config (e.g. language selection from client)
            # ------------------------------------------------------------------
            if "text" in msg:
                try:
                    data = json.loads(msg["text"])
                    if isinstance(data, dict) and data.get("type") == "config":
                        lang = data.get("target_language", "").lower().strip()
                        if lang and lang in _SUPPORTED_LANGS:
                            _connection_target_lang[conn_id] = lang
                            logger.debug(
                                "conn %d → target language set to %s", conn_id, lang
                            )
                except (json.JSONDecodeError, TypeError):
                    # Ignore malformed config messages; keep current settings.
                    pass
                continue

            # ------------------------------------------------------------------
            # Handle binary audio payload
            # ------------------------------------------------------------------
            if "bytes" not in msg:
                continue

            audio_bytes: bytes = msg["bytes"]
            target_lang: str = _connection_target_lang.get(conn_id, DEFAULT_TARGET_LANGUAGE)

            # Basic size guardrail
            if len(audio_bytes) > MAX_AUDIO_BYTES:
                await manager.send_json(
                    websocket,
                    {
                        "error": "audio_too_large",
                        "message": "Audio clip is too large. Please record a shorter segment.",
                        "max_bytes": MAX_AUDIO_BYTES,
                        "received_bytes": len(audio_bytes),
                    },
                )
                continue

            start_time = time.time()
            loop = asyncio.get_running_loop()

            # ------------------------------------------------------------------
            # Step 1: Transcribe
            # ------------------------------------------------------------------
            try:
                original_text, detected_lang = await loop.run_in_executor(
                    None, lambda: transcribe(audio_bytes)
                )
            except Exception:
                logger.exception("STT transcription failed for conn %d", conn_id)
                await manager.send_json(
                    websocket,
                    {
                        "error": "processing_failed",
                        "message": "Failed to process audio. Please try again with a shorter clip.",
                    },
                )
                continue

            stt_time = round(time.time() - start_time, 2)

            # Send early transcription response (improves perceived latency)
            await manager.send_json(
                websocket,
                {
                    "type": "transcription",
                    "original_transcript": original_text,
                    "original_text": original_text,
                    "transcript": original_text,
                    "detected_language": detected_lang,
                    "stt_time": stt_time,
                },
            )

            if not original_text.strip():
                # Nothing to translate — emit a soft warning and move on
                await manager.send_json(
                    websocket,
                    {
                        "error": "empty_transcript",
                        "message": "No speech detected. Please speak clearly and try again.",
                    },
                )
                continue

            # ------------------------------------------------------------------
            # Step 2: Translate
            # ------------------------------------------------------------------
            try:
                translated_text: str = await loop.run_in_executor(
                    None, lambda: translate(original_text, target_lang, source_lang=detected_lang)
                )
            except Exception:
                logger.exception("Translation failed for conn %d", conn_id)
                await manager.send_json(
                    websocket,
                    {
                        "error": "translation_failed",
                        "message": "Translation failed. Please try again.",
                        "detected_language": detected_lang,
                        "original_transcript": original_text,
                        "target_language": target_lang,
                    },
                )
                continue

            if not translated_text or not translated_text.strip():
                await manager.send_json(
                    websocket,
                    {
                        "error": "translation_failed",
                        "message": "Translation returned an empty result. Please try again.",
                        "detected_language": detected_lang,
                        "original_transcript": original_text,
                        "target_language": target_lang,
                    },
                )
                continue

            # Send translated text immediately before TTS finishes (improves perceived latency)
            await manager.send_json(
                websocket,
                {
                    "type": "translation_text",
                    "target_language": target_lang,
                    "original_transcript": original_text,
                    "transcript": original_text,
                    "translated_text": translated_text,
                    "detected_language": detected_lang,
                    "translation_time": round(time.time() - start_time, 2),
                },
            )

            # ------------------------------------------------------------------
            # Step 3: Synthesize (best-effort — empty audio is handled gracefully)
            # ------------------------------------------------------------------
            try:
                audio_output: bytes = await loop.run_in_executor(
                    None, lambda: synthesize(translated_text, target_lang)
                )
            except Exception:
                logger.warning("TTS synthesis failed for conn %d; continuing without audio.", conn_id)
                audio_output = b""

            processing_time = round(time.time() - start_time, 2)

            translated_audio_base64 = (
                base64.b64encode(audio_output).decode("utf-8") if audio_output else ""
            )
            translated_audio_url = (
                f"data:audio/mpeg;base64,{translated_audio_base64}"
                if translated_audio_base64
                else ""
            )

            await manager.send_json(
                websocket,
                {
                    "type": "translation",
                    "target_language": target_lang,
                    "original_transcript": original_text,
                    "transcript": original_text,
                    "translated_text": translated_text,
                    "detected_language": detected_lang,
                    "processing_time": processing_time,
                    "translated_audio_url": translated_audio_url,
                    "translated_audio": translated_audio_base64,
                },
            )

            if not audio_output:
                await manager.send_json(
                    websocket,
                    {
                        "type": "tts_status",
                        "error": "tts_failed",
                        "message": "Translated text is ready, but speech synthesis failed.",
                        "detected_language": detected_lang,
                        "original_transcript": original_text,
                        "translated_text": translated_text,
                        "target_language": target_lang,
                    },
                )

    except WebSocketDisconnect:
        logger.info("Client conn %d disconnected.", conn_id)
    except Exception:
        logger.exception("Unexpected error in WebSocket handler for conn %d.", conn_id)
    finally:
        _connection_target_lang.pop(conn_id, None)
        manager.disconnect(websocket)
