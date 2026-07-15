"""
bcet-ai/app/agents/learning_path_agent.py
Same upgrades as career_assistant_agent.py: non-blocking generate() via
asyncio.to_thread, safe JSON extraction, validated through AIResponse.
"""
import asyncio
import json
from app.providers.gemini_provider import generate
from app.prompts.learning_path import SYSTEM_PROMPT
from app.schemas.response import AIResponse
from app.utils.parsing import extract_json
from app.agents.safe_response import provider_error_response


async def run(context: dict) -> AIResponse:
    prompt = f"{SYSTEM_PROMPT}\n\nContext: {json.dumps(context)}"
    try:
        raw = await asyncio.to_thread(generate, prompt)
    except Exception as error:
        return provider_error_response("learning_path", {"summary": "", "nextSteps": []}, error)

    parsed = extract_json(raw)
    if parsed is not None:
        try:
            return AIResponse(**parsed)
        except Exception:
            pass

    return AIResponse(
        success=True,
        agent="learning_path",
        confidence=40,
        reasoning=["Could not parse a structured response from the model"],
        data={"summary": raw, "nextSteps": []},
    )
