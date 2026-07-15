"""
bcet-ai/app/routers/resume_review.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/resume-review
Payload from Node: { userId, context: {resume?} } — no question/query field,
Node's resumeReviewController doesn't send one.
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.resume_review_agent import run

router = APIRouter()


@router.post("/resume-review", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def resume_review(payload: dict):
    context = payload.get("context", {})
    return await run(context)
