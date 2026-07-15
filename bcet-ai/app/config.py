"""
bcet-ai/app/config.py
Loads env vars once at import time. Local dev reads .env via python-dotenv;
on Railway these come from the dashboard's Variables tab (no .env file there).
"""
import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_PRIMARY_API_KEY = os.getenv("GEMINI_PRIMARY_API_KEY") or os.getenv("GEMINI_API_KEY")
GEMINI_SECONDARY_API_KEY = os.getenv("GEMINI_SECONDARY_API_KEY")
if not GEMINI_SECONDARY_API_KEY and os.getenv("GEMINI_PRIMARY_API_KEY"):
    GEMINI_SECONDARY_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_API_KEYS = [
    key for key in (GEMINI_PRIMARY_API_KEY, GEMINI_SECONDARY_API_KEY)
    if key
]
GEMINI_MODEL_NAME = os.getenv("GEMINI_MODEL_NAME", "gemini-flash-latest")
INTERNAL_KEY = os.getenv("AI_SERVICE_INTERNAL_KEY")

# ── NEW (Phase 1 hardening) ─────────────────────────────────────────
# CORS origin lock. Defaults to localhost so local dev keeps working
# without touching .env, but Railway/production MUST set
# NODE_BACKEND_ORIGIN to the real deployed Node backend URL — otherwise
# any website in the world could call this service from a browser.
ALLOWED_ORIGIN = os.getenv("NODE_BACKEND_ORIGIN", "http://localhost:5000")

# Fail loud at startup, not on the first request — same discipline as
# Node's config/env.js REQUIRED_ENV_VARS check.
_missing = [
    name for name, value in
    [("GEMINI_PRIMARY_API_KEY or GEMINI_API_KEY", GEMINI_API_KEYS), ("AI_SERVICE_INTERNAL_KEY", INTERNAL_KEY)]
    if not value
]
if _missing:
    raise RuntimeError(
        f"Missing required environment variables: {', '.join(_missing)}. "
        f"Check your .env file (local) or Railway Variables tab (deployed)."
    )
