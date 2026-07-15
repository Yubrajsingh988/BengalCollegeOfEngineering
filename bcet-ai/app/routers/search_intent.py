"""
bcet-ai/app/routers/search_intent.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/search-intent
Payload from Node: { userId, context: {}, query? } — requiredContextKeys is []
for this agent (agentConfig.js), so context is always empty; only query matters.
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.search_intent_agent import run

router = APIRouter()


@router.post("/search-intent", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def search_intent(payload: dict):
    query = payload.get("query", "")
    return await run(query)
