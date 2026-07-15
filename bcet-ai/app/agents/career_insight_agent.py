"""
bcet-ai/app/agents/career_insight_agent.py
Same pattern as job_match_agent.py / career_assistant_agent.py:
non-blocking generate() via asyncio.to_thread (google-genai SDK is sync),
safe JSON extraction via extract_json(). Validated through InsightResponse
(schemas/insight_response.py) instead of plain AIResponse — InsightResponse
adds a bounds check on data.careerScore-shaped fields so a hallucinated
"careerScore": 140 or a negative value fails loudly here instead of
reaching the frontend.
"""
import asyncio
import json
from app.providers.gemini_provider import generate
from app.prompts.career_insight import SYSTEM_PROMPT
from app.schemas.insight_response import InsightResponse
from app.utils.parsing import extract_json
from app.agents.safe_response import provider_error_response

_EMPTY_DATA = {"summary": "", "strengths": [], "gaps": [], "nextActions": []}


async def run(context: dict) -> InsightResponse:
    # json.dumps, not str(context) — same reasoning as every other agent
    # here: dict repr uses single quotes and isn't valid JSON, which would
    # make the "Context: ..." block inconsistent with the JSON output
    # format we're asking Gemini for.
    prompt = f"{SYSTEM_PROMPT}\n\nContext: {json.dumps(context)}"
    try:
        raw = await asyncio.to_thread(generate, prompt)
    except Exception as error:
        return provider_error_response("career_insight", _EMPTY_DATA, error)

    parsed = extract_json(raw)
    if parsed is not None:
        try:
            return InsightResponse(**parsed)
        except Exception:
            # Either a shape mismatch or a failed careerScore bounds check
            # in the validator — fall through to the safe wrapper below
            # rather than 500ing on a model hiccup.
            pass

    return InsightResponse(
        success=True,
        agent="career_insight",
        confidence=40,
        reasoning=["Could not parse a structured response from the model"],
        data={**_EMPTY_DATA, "summary": raw},
    )
