"""
bcet-ai/app/routers/mentor_match.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/mentor-match
Payload from Node: { userId, context: {mentors?} } — no question field,
mentorProfile.controller.js's getAIRankedMentorsController doesn't send one.
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.mentor_match_agent import run

router = APIRouter()


@router.post("/mentor-match", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def mentor_match(payload: dict):
    context = payload.get("context", {})
    return await run(context)
