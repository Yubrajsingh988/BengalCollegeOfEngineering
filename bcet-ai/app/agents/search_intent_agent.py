"""
bcet-ai/app/agents/search_intent_agent.py
Same upgrades as career_assistant_agent.py, plus: an empty/missing query is
handled before calling Gemini at all (no context, nothing for the model to
work with — no point spending a Gemini call on it).
"""
import asyncio
from app.providers.gemini_provider import generate
from app.prompts.search_intent import SYSTEM_PROMPT
from app.schemas.response import AIResponse
from app.utils.parsing import extract_json
from app.agents.safe_response import provider_error_response


async def run(query: str) -> AIResponse:
    query = (query or "").strip()

    if not query:
        return AIResponse(
            success=True,
            agent="search_intent",
            confidence=0,
            reasoning=["Empty query — nothing to parse"],
            data={"intentType": "resource", "keywords": []},
        )

    prompt = f"{SYSTEM_PROMPT}\n\nQuery: {query}"
    try:
        raw = await asyncio.to_thread(generate, prompt)
    except Exception as error:
        return provider_error_response("search_intent", {"intentType": "resource", "keywords": []}, error)

    parsed = extract_json(raw)
    if parsed is not None:
        try:
            return AIResponse(**parsed)
        except Exception:
            pass

    return AIResponse(
        success=True,
        agent="search_intent",
        confidence=40,
        reasoning=["Could not parse a structured response from the model"],
        data={"answer": raw},
    )
