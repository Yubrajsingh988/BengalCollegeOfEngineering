from app.schemas.response import AIResponse


def provider_error_response(agent: str, data: dict, error: Exception) -> AIResponse:
    return AIResponse(
        success=False,
        agent=agent,
        confidence=0,
        reasoning=[f"AI provider unavailable: {type(error).__name__}"],
        data=data,
    )
