"""
bcet-ai/app/routers/job_match.py
Called by Node's aiOrchestrator.js -> POST {AI_SERVICE_URL}/ai/job-match
Payload from Node: { userId, context: {jobMatch?} } — no question field,
job.controller.js's getJobByIdController doesn't send one. context.jobMatch
is null if jobId wasn't in scope (no ?explain=true / no jobId resolved) —
handled gracefully inside job_match_agent.run(), not here.
"""
from fastapi import APIRouter, Depends
from app.middleware.auth import verify_internal_key
from app.schemas.response import AIResponse
from app.agents.job_match_agent import run

router = APIRouter()


@router.post("/job-match", dependencies=[Depends(verify_internal_key)], response_model=AIResponse)
async def job_match(payload: dict):
    context = payload.get("context", {})
    return await run(context)
