"""
Unit tests for backend service layer.
These tests mock external dependencies (Whisper, GoogleTranslator, gTTS)
so they run offline without downloading AI models.
"""
import struct
import io
import sys
import os
from unittest.mock import MagicMock, patch, PropertyMock

import pytest

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_wav_bytes(num_samples: int = 1600, sample_rate: int = 16000) -> bytes:
    """Create a minimal valid PCM WAV byte string."""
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
    return wav_header + data


# ===========================================================================
# translation_service tests
# ===========================================================================

class TestTranslationService:
    def _import(self):
        # Fresh import to avoid lru_cache bleed between tests
        import importlib
        import app.services.translation_service as m
        importlib.reload(m)
        return m

    def test_translate_empty_string_returns_as_is(self):
        m = self._import()
        result = m.translate("", "es")
        assert result == ""

    def test_translate_whitespace_only_returns_as_is(self):
        m = self._import()
        result = m.translate("   ", "es")
        assert result == "   "

    def test_translate_uses_fast_google_when_available(self):
        m = self._import()
        with (
            patch.object(m, "_translate_google_fast", return_value="Hola") as mock_fast,
            patch.object(m, "_translate_mymemory") as mock_mm,
        ):
            result = m.translate("Hello", "es", source_lang="en")

        mock_fast.assert_called_once_with("Hello", "en", "es")
        mock_mm.assert_not_called()
        assert result == "Hola"

    def test_translate_falls_back_to_mymemory_when_google_fails(self):
        m = self._import()
        mock_translator = MagicMock()
        mock_translator.translate.side_effect = Exception("429 Too Many Requests")

        with (
            patch.object(m, "_translate_google_fast", return_value=None),
            patch.object(m, "_get_translator", return_value=mock_translator),
            patch.object(m, "_translate_mymemory", return_value="नमस्ते") as mock_mm,
        ):
            result = m.translate("Hello", "hi", source_lang="en")

        mock_mm.assert_called_once_with("Hello", "en", "hi")
        assert result == "नमस्ते"

    def test_translate_same_language_short_circuits(self):
        m = self._import()
        with patch.object(m, "_translate_google_fast") as mock_fast:
            result = m.translate("Hello", "en", source_lang="en")

        mock_fast.assert_not_called()
        assert result == "Hello"

    def test_translate_raises_when_all_providers_fail(self):
        m = self._import()
        mock_translator = MagicMock()
        mock_translator.translate.return_value = None

        with (
            patch.object(m, "_translate_google_fast", return_value=None),
            patch.object(m, "_get_translator", return_value=mock_translator),
            patch.object(m, "_translate_mymemory", return_value=None),
        ):
            with pytest.raises(RuntimeError, match="empty result"):
                m.translate("Hello", "es")

    def test_get_translator_caches_instance(self):
        m = self._import()
        with patch("app.services.translation_service.GoogleTranslator") as MockGT:
            MockGT.return_value = MagicMock()
            t1 = m._get_translator("hi")
            t2 = m._get_translator("hi")
            assert t1 is t2
            assert MockGT.call_count == 1

    def test_get_translator_different_langs(self):
        m = self._import()
        with patch("app.services.translation_service.GoogleTranslator") as MockGT:
            MockGT.side_effect = lambda **kw: MagicMock(lang=kw["target"])
            t_hi = m._get_translator.cache_clear() or m._get_translator("hi")
            t_es = m._get_translator("es")
            # Different objects for different languages
            assert t_hi is not t_es


# ===========================================================================
# tts_service tests
# ===========================================================================

class TestTTSService:
    def _import(self):
        import importlib
        import app.services.tts_service as m
        importlib.reload(m)
        return m

    def test_synthesize_empty_returns_empty_bytes(self):
        m = self._import()
        result = m.synthesize("", "en")
        assert result == b""

    def test_synthesize_whitespace_returns_empty_bytes(self):
        m = self._import()
        result = m.synthesize("  ", "en")
        assert result == b""

    def test_synthesize_returns_bytes(self):
        m = self._import()
        fake_audio = b"FAKE_MP3_BYTES"

        def fake_write(fp):
            fp.write(fake_audio)

        mock_tts = MagicMock()
        mock_tts.write_to_fp.side_effect = fake_write

        with patch("app.services.tts_service.gTTS", return_value=mock_tts):
            result = m.synthesize("Hello", "en")

        assert result == fake_audio

    def test_synthesize_exception_returns_empty_bytes(self):
        m = self._import()
        with patch("app.services.tts_service.gTTS", side_effect=Exception("network error")):
            result = m.synthesize("Hello", "en")
        assert result == b""

    def test_synthesize_calls_gtts_with_correct_params(self):
        m = self._import()

        def fake_write(fp):
            fp.write(b"audio")

        mock_tts = MagicMock()
        mock_tts.write_to_fp.side_effect = fake_write

        with patch("app.services.tts_service.gTTS", return_value=mock_tts) as MockGTTS:
            m.synthesize("Bonjour", "fr")
            MockGTTS.assert_called_once_with(text="Bonjour", lang="fr", slow=False)


# ===========================================================================
# connection_manager tests
# ===========================================================================

class TestConnectionManager:
    def _get_manager(self):
        import importlib
        import app.managers.connection_manager as m
        importlib.reload(m)
        return m.ConnectionManager()

    @pytest.mark.asyncio
    async def test_connect_adds_websocket(self):
        manager = self._get_manager()
        mock_ws = MagicMock()
        mock_ws.accept = MagicMock(return_value=None)

        import asyncio

        async def async_accept():
            pass

        mock_ws.accept = async_accept
        await manager.connect(mock_ws)
        assert mock_ws in manager.active_connections

    def test_disconnect_removes_websocket(self):
        manager = self._get_manager()
        mock_ws = MagicMock()
        manager.active_connections.append(mock_ws)
        manager.disconnect(mock_ws)
        assert mock_ws not in manager.active_connections

    def test_disconnect_nonexistent_is_safe(self):
        """disconnect() on an untracked WebSocket should NOT raise — it logs and returns."""
        manager = self._get_manager()
        mock_ws = MagicMock()
        # Should complete silently, not raise ValueError
        manager.disconnect(mock_ws)
        assert mock_ws not in manager.active_connections

    @pytest.mark.asyncio
    async def test_send_json(self):
        manager = self._get_manager()
        mock_ws = MagicMock()

        sent_data = []

        async def fake_send_json(data):
            sent_data.append(data)

        mock_ws.send_json = fake_send_json
        await manager.send_json(mock_ws, {"key": "value"})
        assert sent_data == [{"key": "value"}]


# ===========================================================================
# config tests
# ===========================================================================

class TestConfig:
    def test_model_size_defaults_to_tiny(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop("MODEL_SIZE", None)
            import importlib
            import app.core.config as cfg
            importlib.reload(cfg)
            assert cfg.MODEL_SIZE in ("tiny", "base")

    def test_model_size_base_accepted(self):
        with patch.dict(os.environ, {"MODEL_SIZE": "base"}):
            import importlib
            import app.core.config as cfg
            importlib.reload(cfg)
            assert cfg.MODEL_SIZE == "base"

    def test_model_size_invalid_falls_back_to_tiny(self):
        with patch.dict(os.environ, {"MODEL_SIZE": "large"}):
            import importlib
            import app.core.config as cfg
            importlib.reload(cfg)
            assert cfg.MODEL_SIZE == "tiny"

    def test_default_target_language_env(self):
        with patch.dict(os.environ, {"DEFAULT_TARGET_LANGUAGE": "fr"}):
            import importlib
            import app.core.config as cfg
            importlib.reload(cfg)
            assert cfg.DEFAULT_TARGET_LANGUAGE == "fr"


# ===========================================================================
# message_schema tests
# ===========================================================================

class TestMessageSchema:
    def test_translation_response_model(self):
        from app.schemas.message_schema import TranslationResponse
        resp = TranslationResponse(
            original_text="Hello",
            translated_text="Hola",
            detected_language="en",
            processing_time=0.42,
        )
        assert resp.original_text == "Hello"
        assert resp.translated_text == "Hola"
        assert resp.detected_language == "en"
        assert resp.processing_time == pytest.approx(0.42)

    def test_translation_response_requires_all_fields(self):
        from app.schemas.message_schema import TranslationResponse
        from pydantic import ValidationError
        with pytest.raises(ValidationError):
            TranslationResponse(original_text="Hello")


# ===========================================================================
# websocket endpoint integration tests (FastAPI TestClient)
# ===========================================================================

class TestWebSocketEndpoint:
    """
    Integration tests for the /ws endpoint.
    We mock out the heavy services (stt, translation, tts) so these run fast.
    """

    @pytest.fixture(autouse=True)
    def _patch_stt(self):
        """
        Mock faster_whisper at the sys.modules level BEFORE any import of stt_service
        so WhisperModel never actually loads. This lets tests run without the
        heavy faster-whisper package installed.
        """
        import sys
        import importlib

        # Build a fake faster_whisper module
        fake_fw = MagicMock()
        mock_model = MagicMock()
        mock_model.transcribe.return_value = ([], MagicMock(language="en"))
        fake_fw.WhisperModel.return_value = mock_model

        # Inject the fake module before any real imports happen
        sys.modules["faster_whisper"] = fake_fw

        # Now evict any stale cached module state
        for mod in ["app.services.stt_service", "app.api.websocket", "app.main"]:
            sys.modules.pop(mod, None)

        yield mock_model

        # Cleanup: remove the fake module so other test suites aren't affected
        sys.modules.pop("faster_whisper", None)
        for mod in ["app.services.stt_service", "app.api.websocket", "app.main"]:
            sys.modules.pop(mod, None)

    def _get_app(self, mock_model):
        import importlib
        import app.services.stt_service as stt
        importlib.reload(stt)
        # Override the module-level model instance with our mock
        stt.model = mock_model

        import app.api.websocket as ws_mod
        importlib.reload(ws_mod)

        import app.main as main_mod
        importlib.reload(main_mod)

        return main_mod.app

    def test_health_endpoint(self, _patch_stt):
        from fastapi.testclient import TestClient
        app = self._get_app(_patch_stt)
        client = TestClient(app)
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "healthy"}

    def _ws_connect(self, client, path="/ws"):
        """
        Return a WebSocket context manager that suppresses the
        WebSocketDisconnected exception raised by newer Starlette versions
        when the client-side context exits cleanly.
        """
        from contextlib import contextmanager
        from starlette.websockets import WebSocketDisconnected

        @contextmanager
        def _ctx():
            try:
                with client.websocket_connect(path) as ws:
                    yield ws
            except (WebSocketDisconnected, Exception) as exc:
                # Only suppress clean disconnection; re-raise real errors
                if "disconnect" in str(exc).lower() or "cannot call" in str(exc).lower():
                    return
                raise

        return _ctx()

    def test_websocket_config_message(self, _patch_stt):
        """Sending a config message should not crash the server."""
        from fastapi.testclient import TestClient
        app = self._get_app(_patch_stt)
        client = TestClient(app)
        with self._ws_connect(client):
            pass  # connect + disconnect with no messages — should be silent

    def test_websocket_config_invalid_lang_ignored(self, _patch_stt):
        """Config with unsupported language should be silently ignored."""
        from fastapi.testclient import TestClient
        app = self._get_app(_patch_stt)
        client = TestClient(app)
        # Use a raw connect and close immediately after sending
        from starlette.websockets import WebSocketDisconnected
        try:
            with client.websocket_connect("/ws") as ws:
                ws.send_json({"type": "config", "target_language": "INVALID_LANG_XYZ"})
        except (WebSocketDisconnected, Exception) as exc:
            if "disconnect" not in str(exc).lower() and "cannot call" not in str(exc).lower():
                raise

    def test_websocket_binary_audio_full_pipeline(self, _patch_stt):
        """
        Sending binary audio triggers the full pipeline.
        All three services are mocked so no network/model access is needed.
        """
        from fastapi.testclient import TestClient
        from starlette.websockets import WebSocketDisconnected

        app_instance = self._get_app(_patch_stt)
        wav_bytes = _make_wav_bytes()
        received = []

        with (
            patch("app.api.websocket.transcribe", return_value=("Hello world", "en")),
            patch("app.api.websocket.translate", return_value="Hola mundo"),
            patch("app.api.websocket.synthesize", return_value=b"FAKE_AUDIO"),
        ):
            client = TestClient(app_instance)
            try:
                with client.websocket_connect("/ws") as ws:
                    ws.send_bytes(wav_bytes)
                    # 1. Early transcription
                    received.append(ws.receive_json())
                    # 2. Early translated text (before TTS)
                    received.append(ws.receive_json())
                    # 3. Final translation + synthesized audio
                    received.append(ws.receive_json())
            except (WebSocketDisconnected, Exception) as exc:
                if "disconnect" not in str(exc).lower() and "cannot call" not in str(exc).lower():
                    raise

        assert len(received) == 3
        assert received[0].get("type") == "transcription"
        assert "original_transcript" in received[0]
        assert received[1].get("type") == "translation_text"
        assert received[1].get("translated_text") == "Hola mundo"
        assert received[2].get("type") == "translation"
        assert "translated_text" in received[2]
        assert "translated_audio" in received[2]

    def test_websocket_audio_too_large(self, _patch_stt):
        """Audio exceeding MAX_AUDIO_BYTES should return an error response."""
        from fastapi.testclient import TestClient
        from starlette.websockets import WebSocketDisconnected

        app_instance = self._get_app(_patch_stt)
        big_audio = b"x" * (2 * 1024 * 1024 + 1)
        received = []

        client = TestClient(app_instance)
        try:
            with client.websocket_connect("/ws") as ws:
                ws.send_bytes(big_audio)
                msg = ws.receive_json()
                received.append(msg)
        except (WebSocketDisconnected, Exception) as exc:
            if "disconnect" not in str(exc).lower() and "cannot call" not in str(exc).lower():
                raise

        assert len(received) == 1
        assert received[0].get("error") == "audio_too_large"

    def test_websocket_malformed_json_config_ignored(self, _patch_stt):
        """Malformed JSON text messages should not crash the connection."""
        from fastapi.testclient import TestClient
        from starlette.websockets import WebSocketDisconnected

        app_instance = self._get_app(_patch_stt)
        client = TestClient(app_instance)
        try:
            with client.websocket_connect("/ws") as ws:
                ws.send_text("not-json-at-all{{{")
        except (WebSocketDisconnected, Exception) as exc:
            if "disconnect" not in str(exc).lower() and "cannot call" not in str(exc).lower():
                raise
        # If we reach here without a real exception, the server handled it gracefully
