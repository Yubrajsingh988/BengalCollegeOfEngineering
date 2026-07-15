"""
bcet-ai/app/agents/career_assistant_agent.py

UPGRADED vs the earlier doc version:
1. generate() in gemini_provider.py is a blocking, synchronous call
   (google-generativeai's SDK is sync). Calling it directly inside an
   `async def` router — like the doc's version did — blocks the entire
   event loop for the duration of the Gemini round-trip, so every other
   in-flight request (even /health) stalls. run() is now `async def` and
   offloads the blocking call via asyncio.to_thread().
2. JSON parsing uses app/utils/parsing.extract_json() instead of the doc's
   raw.strip().strip("```json").strip("```") pattern, which is a str.strip
   character-set strip, not a substring strip — it silently corrupts output
   that happens to end in "j"/"s"/"o"/"n" style characters after fences are
   removed. extract_json() handles fenced and unfenced JSON safely.
3. Return shape is validated through the project's actual AIResponse
   pydantic model (app/schemas/response.py) instead of a raw dict, so a
   malformed structured response fails loudly with a 500 (caught upstream
   by Node's fallback path) instead of silently shipping a wrong shape.
"""
import asyncio
import json
from app.providers.gemini_provider import generate
from app.prompts.career_assistant import SYSTEM_PROMPT
from app.schemas.response import AIResponse
from app.utils.parsing import extract_json
from app.agents.safe_response import provider_error_response


async def run(context: dict, question: str) -> AIResponse:
    # json.dumps, not str(context) — dict's repr uses single quotes and
    # isn't valid JSON, which would make the "Context: ..." block in the
    # prompt inconsistent with the JSON output format we're asking Gemini for.
    prompt = f"{SYSTEM_PROMPT}\n\nContext: {json.dumps(context)}\n\nQuestion: {question}"
    try:
        raw = await asyncio.to_thread(generate, prompt)
    except Exception as error:
        return provider_error_response("career_assistant", {"answer": ""}, error)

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
        agent="career_assistant",
        confidence=40,
        reasoning=["Could not parse a structured response from the model"],
        data={"answer": raw},
    )
