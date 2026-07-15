"""
bcet-ai/app/schemas/response.py
Every agent router returns this exact shape. Node's aiOrchestrator.js
spreads `data` into its own response — the top-level `data` field here
must always exist, even if empty, or Node's spread silently loses fields.
"""
from pydantic import BaseModel
from typing import Any, List


class AIResponse(BaseModel):
    success: bool
    agent: str
    confidence: int          # 0-100
    reasoning: List[str]
    data: Any
