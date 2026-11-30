from __future__ import annotations

import functools
import logging
import time

import httpx
from deep_translator import GoogleTranslator

logger = logging.getLogger(__name__)

# Persistent HTTP client for connection pooling (avoids repeated TLS handshakes)
_http_client = httpx.Client(
    timeout=httpx.Timeout(5.0, connect=3.0),
    follow_redirects=True,
    headers={"User-Agent": "Mozilla/5.0"},
)

# If Google returns 429 Too Many Requests, skip it for a cooldown window
# so subsequent requests fall back to MyMemory immediately without waiting.
_GOOGLE_COOLDOWN_SECONDS = 60.0
_google_cooldown_until: float = 0.0


# Cache translator instances per target language to avoid recreation overhead
@functools.lru_cache(maxsize=32)
def _get_translator(target_lang: str) -> GoogleTranslator:
    return GoogleTranslator(source="auto", target=target_lang)


def _normalize_lang(lang: str | None) -> str:
    if not lang:
        return "auto"
    cleaned = lang.strip().lower()
    if cleaned in ("", "unknown", "auto"):
        return "auto"
    return cleaned


def _translate_google_fast(text: str, source_lang: str, target_lang: str) -> str | None:
    """Call Google Translate's lightweight JSON endpoint with a strict timeout."""
    global _google_cooldown_until
    if time.monotonic() < _google_cooldown_until:
        return None

    try:
        resp = _http_client.get(
            "https://translate.googleapis.com/translate_a/single",
            params={
                "client": "gtx",
                "sl": source_lang,
                "tl": target_lang,
                "dt": "t",
                "q": text,
            },
        )
        if resp.status_code == 429:
            _google_cooldown_until = time.monotonic() + _GOOGLE_COOLDOWN_SECONDS
            logger.warning("Google Translate returned 429; entering %ds cooldown.", int(_GOOGLE_COOLDOWN_SECONDS))
            return None
        resp.raise_for_status()
        data = resp.json()
        if isinstance(data, list) and data and isinstance(data[0], list):
            parts = [seg[0] for seg in data[0] if isinstance(seg, list) and seg and seg[0]]
            result = "".join(parts).strip()
            if result:
                return result
    except Exception as exc:
        logger.debug("Fast Google Translate endpoint failed: %s", exc)
    return None


def _translate_mymemory(text: str, source_lang: str, target_lang: str) -> str | None:
    """Fallback to MyMemory API when Google Translate is rate-limited."""
    src = "en" if source_lang == "auto" else source_lang
    tgt = "zh-CN" if target_lang == "zh-cn" else target_lang
    if src == tgt:
        return text

    try:
        resp = _http_client.get(
            "https://api.mymemory.translated.net/get",
            params={"q": text, "langpair": f"{src}|{tgt}"},
        )
        resp.raise_for_status()
        payload = resp.json()
        translated = (payload.get("responseData") or {}).get("translatedText")
        status = payload.get("responseStatus")
        if status == 200 and isinstance(translated, str) and translated.strip():
            return translated.strip()
    except Exception as exc:
        logger.warning("MyMemory fallback translation failed: %s", exc)
    return None


@functools.lru_cache(maxsize=512)
def _translate_cached(text: str, source_lang: str, target_lang: str) -> str:
    # 1. Try fast Google JSON API (unless in 429 cooldown)
    translated = _translate_google_fast(text, source_lang, target_lang)

    # 2. Try deep_translator (only if Google is not in 429 cooldown)
    if not translated and time.monotonic() >= _google_cooldown_until:
        try:
            translator = _get_translator(target_lang)
            candidate = translator.translate(text)
            if candidate and candidate.strip():
                translated = candidate.strip()
        except Exception as exc:
            logger.warning("deep_translator GoogleTranslator failed: %s", exc)

    # 3. Fallback to MyMemory API
    if not translated:
        translated = _translate_mymemory(text, source_lang, target_lang)

    if not translated:
        raise RuntimeError("Translation returned empty result")

    logger.debug(
        "Translated %d chars (%s -> %s, %d chars)",
        len(text),
        source_lang,
        target_lang,
        len(translated),
    )
    return translated


def translate(text: str, target_lang: str, source_lang: str = "auto") -> str:
    """Translate *text* to *target_lang* with caching and automatic fallback.

    Uses Google Translate as primary and falls back to MyMemory when Google
    rate-limits (HTTP 429) or fails.

    Args:
        text: Source text to translate.
        target_lang: Target language code (e.g. ``"hi"``, ``"es"``, ``"zh-cn"``).
        source_lang: Optional detected source language code (e.g. ``"en"``).

    Returns:
        The translated string.

    Raises:
        RuntimeError: If all translation providers fail or return empty output.
    """
    if not text or not text.strip():
        return text

    src = _normalize_lang(source_lang)
    tgt = target_lang.strip().lower()

    if src != "auto" and src == tgt:
        return text

    return _translate_cached(text.strip(), src, tgt)
