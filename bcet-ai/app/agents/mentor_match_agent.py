"""
bcet-ai/app/agents/mentor_match_agent.py
Same upgrades as career_assistant_agent.py: non-blocking generate() via
asyncio.to_thread, safe JSON extraction, validated through AIResponse.
"""
import asyncio
import json
from app.providers.gemini_provider import generate
from app.prompts.mentor_match import SYSTEM_PROMPT
from app.schemas.response import AIResponse
from app.utils.parsing import extract_json
from app.agents.safe_response import provider_error_response


async def run(context: dict) -> AIResponse:
    prompt = f"{SYSTEM_PROMPT}\n\nContext: {json.dumps(context)}"
    try:
        raw = await asyncio.to_thread(generate, prompt)
    except Exception as error:
        return provider_error_response("mentor_match", {"rankedMentorUserIds": [], "note": ""}, error)

    parsed = extract_json(raw)
    if parsed is not None:
        try:
            return AIResponse(**parsed)
        except Exception:
            pass

    return AIResponse(
        success=True,
        agent="mentor_match",
        confidence=40,
        reasoning=["Could not parse a structured response from the model"],
        data={"rankedMentorUserIds": [], "note": raw},
    )
