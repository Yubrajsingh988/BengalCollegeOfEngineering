"""
bcet-ai/app/routers/learning_path.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/learning-path
Payload from Node: { userId, context: {learning?} } — no question field,
learningProgress.controller.js's getAILearningRoadmapController doesn't send one.
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.learning_path_agent import run

router = APIRouter()


@router.post("/learning-path", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def learning_path(payload: dict):
    context = payload.get("context", {})
    return await run(context)
