"""
bcet-ai/app/routers/dummy.py
Phase 2 wiring test only — answers Node's Phase 1 fallback test for real.
Once career_assistant/resume_review/etc. land in Phase 3, this stays as
a permanent health-check agent (cheap, no Gemini call, proves the HTTP
+ auth chain works end-to-end before blaming a real agent for failing).
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse

router = APIRouter()


@router.post("/dummy", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def dummy_agent(payload: dict):
    return AIResponse(
        success=True,
        agent="dummy",
        confidence=100,
        reasoning=["This is a static test response"],
        data={"message": "Python AI service reachable"}
    )
