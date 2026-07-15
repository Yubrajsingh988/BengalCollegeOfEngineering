"""
bcet-ai/app/routers/career_insight.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/career-insight
Payload from Node: { userId, context: {userStatistics} } — no question
field, this agent has no free-text input, it only narrates the numbers
Node already computed and sent.
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.insight_response import InsightResponse
from app.agents.career_insight_agent import run

router = APIRouter()


@router.post("/career-insight", dependencies=[Depends(verify_internal_key)], response_model=InsightResponse)
async def career_insight(payload: dict):
    context = payload.get("context", {})
    return await run(context)
