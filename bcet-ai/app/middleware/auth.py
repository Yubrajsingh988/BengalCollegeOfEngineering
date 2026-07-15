"""
bcet-ai/app/middleware/auth.py
Every route Node calls must depend on this. Without it, the Railway URL
would be a public, unauthenticated Gemini proxy for anyone who finds it.
"""
from fastapi import Header, HTTPException
from app.config import INTERNAL_KEY


async def verify_internal_key(x_internal_api_key: str = Header(...)):
    if x_internal_api_key != INTERNAL_KEY:
        raise HTTPException(status_code=401, detail="Unauthorized")
