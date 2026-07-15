"""
bcet-ai/app/routers/spam_check.py
Called by Node's feedModeration.service.js (via getSuggestion) ->
POST {AI_SERVICE_URL}/ai/spam-check
Payload from Node: { userId, context: {feedPost: {content, userId}} }
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.spam_check_agent import run

router = APIRouter()


@router.post("/spam-check", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def spam_check(payload: dict):
    context = payload.get("context", {})
    return await run(context)
