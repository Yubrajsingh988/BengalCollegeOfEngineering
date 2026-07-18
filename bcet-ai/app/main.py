"""
bcet-ai/app/main.py
Entry point. Run locally: uvicorn app.main:app --reload --port 8000
Railway runs this via railway.json's startCommand with $PORT injected.
Trigger deployment update
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import ALLOWED_ORIGIN  # NEW
from app.routers import (
    dummy, career_assistant, resume_review, search_intent,
    job_match, learning_path, mentor_match,  # Phase 4
    event_recommend, community_recommend, spam_check,  # Phase 5
    career_insight,  # Analytics — narrates the config-driven Career Score
)

app = FastAPI(title="BCET Connect AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[ALLOWED_ORIGIN],   # Phase 1 hardening: locked, no longer "*"
    allow_methods=["POST", "GET"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(dummy.router, prefix="/ai")
app.include_router(career_assistant.router, prefix="/ai")  # Phase 3
app.include_router(resume_review.router, prefix="/ai")     # Phase 3
app.include_router(search_intent.router, prefix="/ai")     # Phase 3
app.include_router(job_match.router, prefix="/ai")          # Phase 4
app.include_router(learning_path.router, prefix="/ai")      # Phase 4
app.include_router(mentor_match.router, prefix="/ai")       # Phase 4
app.include_router(event_recommend.router, prefix="/ai")    # Phase 5
app.include_router(community_recommend.router, prefix="/ai")# Phase 5
app.include_router(spam_check.router, prefix="/ai")         # Phase 5
app.include_router(career_insight.router, prefix="/ai")     # Analytics
