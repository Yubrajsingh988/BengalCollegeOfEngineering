"""
bcet-ai/app/schemas/insight_response.py
Extends the base AIResponse (schemas/response.py) with a validator on
`data`. Two things this guards against, both real failure modes for an
LLM asked to reason about numeric scores:

1. The prompt tells Gemini to NEVER restate careerScore, but models don't
   always follow instructions perfectly. If it echoes back a "careerScore"
   (or similarly named) field anyway, that value must be a valid 0-100
   score — anything outside that range means the model is hallucinating
   a number, not reading the one given in context, and the response
   should be rejected (caught by career_insight_agent.py's except block,
   which falls back to the safe wrapper).
2. strengths/gaps/nextActions must actually be lists, not a model
   occasionally collapsing them into a single string.
"""
from pydantic import field_validator
from app.schemas.response import AIResponse

_SCORE_LIKE_KEYS = {"careerscore", "career_score", "score"}
_LIST_FIELDS = ("strengths", "gaps", "nextActions")


class InsightResponse(AIResponse):
    @field_validator("data")
    @classmethod
    def validate_insight_data(cls, value):
        if not isinstance(value, dict):
            # e.g. the fallback wrapper's raw-string case in the agent —
            # allowed through as-is, nothing numeric to bounds-check there.
            return value

        for key, val in value.items():
            if key.lower() in _SCORE_LIKE_KEYS and isinstance(val, (int, float)):
                if not (0 <= val <= 100):
                    raise ValueError(
                        f"Insight agent returned an out-of-bounds score-like value: {key}={val}"
                    )

        for field in _LIST_FIELDS:
            if field in value and not isinstance(value[field], list):
                raise ValueError(f"Insight agent's \"{field}\" must be a list, got {type(value[field]).__name__}")

        return value
