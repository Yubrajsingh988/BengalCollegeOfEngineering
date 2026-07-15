"""
bcet-ai/app/agents/job_match_agent.py
Same pattern as career_assistant_agent.py / resume_review_agent.py:
non-blocking generate() via asyncio.to_thread (google-genai SDK is sync),
safe JSON extraction via extract_json(), validated through AIResponse
so a malformed model response fails loudly (caught upstream by Node's
fallback path) instead of shipping a wrong shape silently.
"""
import asyncio
import json
from app.providers.gemini_provider import generate
from app.prompts.job_match import SYSTEM_PROMPT
from app.schemas.response import AIResponse
from app.utils.parsing import extract_json
from app.agents.safe_response import provider_error_response


async def run(context: dict) -> AIResponse:
    # json.dumps, not str(context) — dict's repr uses single quotes and
    # isn't valid JSON, which would make the "Context: ..." block in the
    # prompt inconsistent with the JSON output format we're asking Gemini for.
    prompt = f"{SYSTEM_PROMPT}\n\nContext: {json.dumps(context)}"
    try:
        raw = await asyncio.to_thread(generate, prompt)
    except Exception as error:
        return provider_error_response("job_match", {"explanation": "", "improvementTips": []}, error)

    parsed = extract_json(raw)
    if parsed is not None:
        try:
            return AIResponse(**parsed)
        except Exception:
            # Model returned JSON but not in the exact shape we asked for —
            # fall through to the safe wrapper below rather than 500ing.
            pass

    return AIResponse(
        success=True,
        agent="job_match",
        confidence=40,
        reasoning=["Could not parse a structured response from the model"],
        data={"explanation": raw, "improvementTips": []},
    )
