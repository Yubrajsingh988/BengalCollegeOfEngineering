"""
Provider router for BCET Connect AI.

Set AI_PROVIDER_ORDER=groq,gemini,openrouter to control failover. The public
interface intentionally stays generate(prompt: str) -> str so agents remain
aligned with the existing project architecture.
"""
import logging

from app.config import (
    AI_PROVIDER_ORDER,
    AI_PROVIDER_TIMEOUT_SECONDS,
    GEMINI_API_KEYS,
    GROQ_API_KEY,
    GROQ_MODEL_NAME,
    OPENROUTER_API_KEY,
    OPENROUTER_APP_NAME,
    OPENROUTER_MODEL_NAME,
    OPENROUTER_SITE_URL,
)
from app.providers.gemini_provider import generate as generate_gemini
from app.providers.openai_compatible_provider import generate_chat_completion

logger = logging.getLogger(__name__)


def _generate_groq(prompt: str) -> str:
    return generate_chat_completion(
        base_url="https://api.groq.com/openai/v1",
        api_key=GROQ_API_KEY,
        model=GROQ_MODEL_NAME,
        prompt=prompt,
        timeout_seconds=AI_PROVIDER_TIMEOUT_SECONDS,
    )


def _generate_openrouter(prompt: str) -> str:
    return generate_chat_completion(
        base_url="https://openrouter.ai/api/v1",
        api_key=OPENROUTER_API_KEY,
        model=OPENROUTER_MODEL_NAME,
        prompt=prompt,
        extra_headers={
            "HTTP-Referer": OPENROUTER_SITE_URL,
            "X-OpenRouter-Title": OPENROUTER_APP_NAME,
        },
        timeout_seconds=AI_PROVIDER_TIMEOUT_SECONDS,
    )


_PROVIDERS = {
    "groq": lambda prompt: _generate_groq(prompt) if GROQ_API_KEY else None,
    "openrouter": lambda prompt: _generate_openrouter(prompt) if OPENROUTER_API_KEY else None,
    "gemini": lambda prompt: generate_gemini(prompt) if GEMINI_API_KEYS else None,
}


def generate(prompt: str) -> str:
    last_error = None

    for provider_name in AI_PROVIDER_ORDER:
        provider = _PROVIDERS.get(provider_name)
        if not provider:
            logger.warning("Skipping unknown AI provider '%s'", provider_name)
            continue

        try:
            result = provider(prompt)
            if result:
                return result
        except Exception as exc:
            last_error = exc
            logger.warning(
                "AI provider '%s' failed: %s",
                provider_name,
                str(exc)[:300],
            )
            continue

    raise RuntimeError(f"All configured AI providers failed: {last_error}")
