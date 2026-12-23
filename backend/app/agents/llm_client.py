from __future__ import annotations

import json
import logging
from typing import Type, TypeVar

from pydantic import BaseModel

from app.config import get_settings

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)


def invoke_gemini_structured(
    *,
    system_instruction: str,
    user_prompt: str,
    schema: Type[T],
) -> tuple[T | None, str]:
    """
    Attempt structured JSON generation via Gemini API and validate with Pydantic.
    Returns (validated_model_or_none, reasoning_mode).
    Never fabricates a Gemini call when GEMINI_API_KEY is absent.
    """
    settings = get_settings()
    if not settings.gemini_configured:
        return None, "DETERMINISTIC_FALLBACK"

    try:
        from google import genai
        from google.genai import types
    except ImportError:
        logger.warning("google-genai package unavailable; falling back to deterministic reasoning.")
        return None, "DETERMINISTIC_FALLBACK"

    client = genai.Client(api_key=settings.gemini_api_key)
    max_attempts = max(1, settings.llm_max_retries + 1)

    for attempt in range(1, max_attempts + 1):
        try:
            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=user_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    response_schema=schema,
                    temperature=0.2,
                ),
            )
            raw_text = (response.text or "").strip()
            parsed = json.loads(raw_text)
            validated = schema.model_validate(parsed)
            return validated, "GEMINI"
        except Exception as exc:
            logger.warning("Gemini structured call attempt %s/%s failed: %s", attempt, max_attempts, type(exc).__name__)

    return None, "DETERMINISTIC_FALLBACK"
