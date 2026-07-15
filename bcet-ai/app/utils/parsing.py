"""
bcet-ai/app/utils/parsing.py
Shared by all Phase 3 agents (career_assistant, resume_review, search_intent).

Why this exists: Gemini almost always wraps JSON in ```json ... ``` fences,
sometimes with leading/trailing prose. The old doc's pattern —
raw.strip().strip("```json").strip("```") — is broken: str.strip(chars)
removes any of the *characters* in the set {`, j, s, o, n} from the ends,
not the literal substring "```json". It happens to look like it works on
clean output but silently mangles anything that starts/ends with a real
"j", "s", "o", or "n" character (e.g. a JSON value ending in "...done"
would lose its trailing "n"). This helper does it properly with regex.
"""
import re
import json
from typing import Any, Optional

_FENCE_RE = re.compile(r"```(?:json)?\s*(.*?)\s*```", re.DOTALL)


def extract_json(raw: str) -> Optional[Any]:
    """
    Best-effort extraction of a JSON object from a raw LLM response.
    Returns the parsed object, or None if nothing parseable was found.
    """
    if not raw:
        return None

    text = raw.strip()

    # Case 1: response is wrapped in a ```json ... ``` or ``` ... ``` fence
    fence_match = _FENCE_RE.search(text)
    candidate = fence_match.group(1).strip() if fence_match else text

    try:
        return json.loads(candidate)
    except json.JSONDecodeError:
        pass

    # Case 2: no clean fence, but a JSON object is embedded in surrounding
    # prose — grab the first {...} span greedily and try that.
    brace_start = candidate.find("{")
    brace_end = candidate.rfind("}")
    if brace_start != -1 and brace_end != -1 and brace_end > brace_start:
        try:
            return json.loads(candidate[brace_start:brace_end + 1])
        except json.JSONDecodeError:
            pass

    return None
