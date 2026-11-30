from __future__ import annotations

import functools
import logging

from deep_translator import GoogleTranslator

logger = logging.getLogger(__name__)


# Cache translator instances per target language to avoid recreation overhead
@functools.lru_cache(maxsize=32)
def _get_translator(target_lang: str) -> GoogleTranslator:
    return GoogleTranslator(source="auto", target=target_lang)


def translate(text: str, target_lang: str) -> str:
    """Translate *text* to *target_lang* using Google Translate.

    Args:
        text: Source text to translate.
        target_lang: BCP-47 language code (e.g. ``"es"``, ``"zh-cn"``).

    Returns:
        The translated string.

    Raises:
        RuntimeError: If the translation API returns an empty result.
    """
    if not text or not text.strip():
        return text

    translator = _get_translator(target_lang)
    translated = translator.translate(text)
    if translated is None:
        raise RuntimeError("Translation returned empty result")

    logger.debug(
        "Translated %d chars → %s (%d chars)", len(text), target_lang, len(translated)
    )
    return translated
