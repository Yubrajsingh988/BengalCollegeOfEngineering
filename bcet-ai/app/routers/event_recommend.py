"""
bcet-ai/app/routers/event_recommend.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/event-recommend
Payload from Node: { userId, context: {events?} }
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.event_recommend_agent import run

router = APIRouter()


@router.post("/event-recommend", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def event_recommend(payload: dict):
    context = payload.get("context", {})
    return await run(context)
