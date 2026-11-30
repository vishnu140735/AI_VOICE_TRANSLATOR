from pydantic import BaseModel

class TranslationResponse(BaseModel):
    original_text: str
    translated_text: str
    detected_language: str
    processing_time: float