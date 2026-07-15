"""
bcet-ai/app/routers/community_recommend.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/community-recommend
Payload from Node: { userId, context: {communities?} }
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.community_recommend_agent import run

router = APIRouter()


@router.post("/community-recommend", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def community_recommend(payload: dict):
    context = payload.get("context", {})
    return await run(context)
