"""
bcet-ai/app/routers/career_assistant.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/career-assistant
Payload from Node: { userId, context: {profile?, resume?}, question? }
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.career_assistant_agent import run

router = APIRouter()


@router.post("/career-assistant", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def career_assistant(payload: dict):
    context = payload.get("context", {})
    question = payload.get("question") or "Give me career guidance based on my profile"
    return await run(context, question)
