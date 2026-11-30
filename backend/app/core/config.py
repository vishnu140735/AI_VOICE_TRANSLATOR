import os
from dotenv import load_dotenv

load_dotenv()

# For CPU, prefer "tiny" or "base". Larger models are very slow.
_raw = os.getenv("MODEL_SIZE", "tiny").lower().strip()
if _raw in ("tiny", "base"):
    MODEL_SIZE = _raw
else:
    MODEL_SIZE = "tiny"  # Fallback to smallest for CPU performance

DEFAULT_TARGET_LANGUAGE = os.getenv("DEFAULT_TARGET_LANGUAGE", "hi")

_raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
ALLOWED_ORIGINS: list[str] = (
    ["*"]
    if not _raw_origins or _raw_origins == "*"
    else [origin.strip() for origin in _raw_origins.split(",") if origin.strip()]
)