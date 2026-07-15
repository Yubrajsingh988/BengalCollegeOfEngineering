"""
bcet-ai/app/agents/event_recommend_agent.py
Same structure as all other agents: asyncio.to_thread for non-blocking
generate(), extract_json() for safe parsing, validated through AIResponse.
"""
import asyncio
import json
from app.providers.gemini_provider import generate
from app.prompts.event_recommend import SYSTEM_PROMPT
from app.schemas.response import AIResponse
from app.utils.parsing import extract_json
from app.agents.safe_response import provider_error_response


async def run(context: dict) -> AIResponse:
    prompt = f"{SYSTEM_PROMPT}\n\nContext: {json.dumps(context)}"
    try:
        raw = await asyncio.to_thread(generate, prompt)
    except Exception as error:
        return provider_error_response("event_recommend", {"recommendedEventIds": [], "note": ""}, error)

    parsed = extract_json(raw)
    if parsed is not None:
        try:
            return AIResponse(**parsed)
        except Exception:
            pass

    return AIResponse(
        success=True,
        agent="event_recommend",
        confidence=40,
        reasoning=["Could not parse a structured response from the model"],
        data={"recommendedEventIds": [], "note": raw},
    )
