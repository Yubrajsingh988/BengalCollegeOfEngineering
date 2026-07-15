"""
bcet-ai/app/agents/spam_check_agent.py
Same structure as all other agents. Falls back to isSpam: false on any
parse failure — consistent with the fallback logic in Node's
feedSpamFallback.js and the "never block silently" rule.
"""
import asyncio
import json
from app.providers.gemini_provider import generate
from app.prompts.spam_check import SYSTEM_PROMPT
from app.schemas.response import AIResponse
from app.utils.parsing import extract_json
from app.agents.safe_response import provider_error_response


async def run(context: dict) -> AIResponse:
    prompt = f"{SYSTEM_PROMPT}\n\nContext: {json.dumps(context)}"
    try:
        raw = await asyncio.to_thread(generate, prompt)
    except Exception as error:
        return provider_error_response("spam_check", {"isSpam": False, "confidence": 0, "reason": ""}, error)

    parsed = extract_json(raw)
    if parsed is not None:
        try:
            return AIResponse(**parsed)
        except Exception:
            pass

    # Safe fallback: parse error = treat as not spam (conservative).
    return AIResponse(
        success=True,
        agent="spam_check",
        confidence=0,
        reasoning=["Could not parse a structured response from the model"],
        data={"isSpam": False, "confidence": 0, "reason": ""},
    )
