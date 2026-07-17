"""
bcet-ai/app/config.py
Loads env vars once at import time. Local dev reads .env via python-dotenv;
on Railway these come from the dashboard's Variables tab (no .env file there).
"""
import os
from dotenv import load_dotenv

load_dotenv()

AI_PROVIDER_ORDER = [
    provider.strip().lower()
    for provider in os.getenv("AI_PROVIDER_ORDER", "groq,gemini,openrouter").split(",")
    if provider.strip()
]
AI_PROVIDER_TIMEOUT_SECONDS = int(os.getenv("AI_PROVIDER_TIMEOUT_SECONDS", "8"))

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL_NAME = os.getenv("GROQ_MODEL_NAME", "llama-3.1-8b-instant")

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_MODEL_NAME = os.getenv("OPENROUTER_MODEL_NAME", "deepseek/deepseek-r1")
OPENROUTER_SITE_URL = os.getenv("OPENROUTER_SITE_URL", "https://bcet-connect.app")
OPENROUTER_APP_NAME = os.getenv("OPENROUTER_APP_NAME", "BCET Connect")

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
_has_any_ai_provider_key = bool(GROQ_API_KEY or OPENROUTER_API_KEY or GEMINI_API_KEYS)
_missing = []
if not _has_any_ai_provider_key:
    _missing.append("GROQ_API_KEY or OPENROUTER_API_KEY or GEMINI_PRIMARY_API_KEY/GEMINI_API_KEY")
if not INTERNAL_KEY:
    _missing.append("AI_SERVICE_INTERNAL_KEY")
if _missing:
    raise RuntimeError(
        f"Missing required environment variables: {', '.join(_missing)}. "
        f"Check your .env file (local) or Railway Variables tab (deployed)."
    )
